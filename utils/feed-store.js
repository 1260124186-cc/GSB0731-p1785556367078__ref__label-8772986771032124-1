// utils/feed-store.js
// 中央数据存储：动态数据获取、分页、运动类型筛选、发布、点赞、评论、用户统计的唯一入口。
// 采用轻量级发布/订阅模式，所有页面通过本 store 读写数据，不再通过 Storage 标志位互相通知。
// 数据源由 data-source.js 提供（模拟后端 / 真实接口可一键切换）。

const dataSource = require('./data-source')
const { relativeTime } = require('./util')

const EVENTS = {
  FEED_UPDATED: 'feedUpdated',
  FEED_LIST_CHANGED: 'feedListChanged',
  MY_FEEDS_CHANGED: 'myFeedsChanged',
  COMMENTS_CHANGED: 'commentsChanged',
  STATS_CHANGED: 'statsChanged',
  RESET: 'reset'
}

const state = {
  feedsById: {},
  feedList: {
    itemIds: [],
    page: 1,
    pageSize: 10,
    hasMore: true,
    sportType: 0,
    loading: false,
    stale: true
  },
  myFeeds: {
    itemIds: [],
    loading: false,
    loaded: false,
    stale: true
  },
  comments: {},
  currentUser: null,
  stats: {
    feedCount: 0,
    likeCount: 0,
    followCount: 0,
    loaded: false,
    stale: true
  }
}

const listeners = new Set()
const likeChains = new Map()

function subscribe(listener) {
  listeners.add(listener)
  return function unsubscribe() {
    listeners.delete(listener)
  }
}

function emit(type, payload) {
  listeners.forEach(function (listener) {
    try {
      listener(type, payload)
    } catch (e) {
      console.error('[feed-store] listener error:', e)
    }
  })
}

function formatFeed(feed) {
  return Object.assign({}, feed, {
    createTimeText: relativeTime(feed.createTime)
  })
}

function formatComment(comment) {
  return Object.assign({}, comment, {
    createTimeText: relativeTime(comment.createTime)
  })
}

function upsertFeed(feed) {
  if (!feed || !feed.id) return null
  const existing = state.feedsById[feed.id]
  const merged = Object.assign({}, existing, feed)
  state.feedsById[feed.id] = merged
  return merged
}

function applyFeedChanges(feedId, changes) {
  const feed = state.feedsById[feedId]
  if (!feed) return
  Object.assign(feed, changes)
  if (changes.createTime !== undefined) {
    feed.createTimeText = relativeTime(changes.createTime)
  } else if (feed.createTime && !feed.createTimeText) {
    feed.createTimeText = relativeTime(feed.createTime)
  }
}

function getFeed(feedId) {
  const feed = state.feedsById[feedId]
  return feed ? Object.assign({}, feed) : null
}

function getFeedListView() {
  return state.feedList.itemIds
    .map(function (id) { return state.feedsById[id] })
    .filter(Boolean)
    .map(function (feed) { return Object.assign({}, feed) })
}

function getMyFeedsView() {
  return state.myFeeds.itemIds
    .map(function (id) { return state.feedsById[id] })
    .filter(Boolean)
    .map(function (feed) { return Object.assign({}, feed) })
}

function getCommentsView(feedId) {
  const ctx = state.comments[feedId]
  if (!ctx) return []
  return ctx.items.map(function (comment) { return Object.assign({}, comment) })
}

function getFeedListState() {
  return {
    page: state.feedList.page,
    pageSize: state.feedList.pageSize,
    hasMore: state.feedList.hasMore,
    sportType: state.feedList.sportType,
    loading: state.feedList.loading,
    stale: state.feedList.stale,
    total: state.feedList.itemIds.length
  }
}

function getMyFeedsState() {
  return {
    loading: state.myFeeds.loading,
    loaded: state.myFeeds.loaded,
    stale: state.myFeeds.stale,
    total: state.myFeeds.itemIds.length
  }
}

function getCommentsState(feedId) {
  const ctx = state.comments[feedId]
  if (!ctx) {
    return { page: 1, pageSize: 20, hasMore: true, loading: false, total: 0 }
  }
  return {
    page: ctx.page,
    pageSize: ctx.pageSize,
    hasMore: ctx.hasMore,
    loading: ctx.loading,
    total: ctx.total
  }
}

function isFeedListStale() {
  return state.feedList.stale
}

function isMyFeedsStale() {
  return state.myFeeds.stale
}

function isStatsStale() {
  return state.stats.stale
}

function getCachedStats() {
  return {
    feedCount: state.stats.feedCount,
    likeCount: state.stats.likeCount,
    followCount: state.stats.followCount
  }
}

function ensureCommentsContext(feedId) {
  if (!state.comments[feedId]) {
    state.comments[feedId] = {
      items: [],
      page: 1,
      pageSize: 20,
      hasMore: true,
      loading: false,
      total: 0
    }
  }
  return state.comments[feedId]
}

function getCurrentAuthor() {
  if (state.currentUser) return state.currentUser
  try {
    const app = getApp()
    if (app && app.globalData && app.globalData.userInfo) {
      return app.globalData.userInfo
    }
  } catch (e) {
    // getApp 不可用时忽略
  }
  return {
    userId: 'user_current',
    nickName: '我',
    avatarUrl: '/images/default-avatar.png'
  }
}

async function loadFeedList(options) {
  options = options || {}
  const refresh = options.refresh === true
  const ctx = state.feedList

  if (ctx.loading) return null
  if (!refresh && !ctx.hasMore) return null

  if (options.sportType !== undefined && options.sportType !== ctx.sportType) {
    ctx.sportType = options.sportType
  }

  ctx.loading = true
  if (refresh) {
    ctx.stale = false
  }

  try {
    const page = refresh ? 1 : ctx.page
    const result = await dataSource.getFeedList({
      page: page,
      pageSize: ctx.pageSize,
      sportType: ctx.sportType || 0
    })

    if (result && result.code === 0) {
      const list = (result.data.list || []).map(formatFeed)
      const newIds = []
      list.forEach(function (feed) {
        const saved = upsertFeed(feed)
        if (saved) newIds.push(saved.id)
      })

      if (refresh) {
        ctx.itemIds = newIds
        ctx.page = 2
      } else {
        const existing = new Set(ctx.itemIds)
        const deduped = newIds.filter(function (id) {
          if (existing.has(id)) return false
          existing.add(id)
          return true
        })
        ctx.itemIds = ctx.itemIds.concat(deduped)
        ctx.page = page + 1
      }
      ctx.hasMore = !!result.data.hasMore
      emit(EVENTS.FEED_LIST_CHANGED, { refresh: refresh })
      return getFeedListView()
    }
    return null
  } finally {
    ctx.loading = false
  }
}

async function loadMyFeeds(options) {
  options = options || {}
  const refresh = options.refresh !== false
  const ctx = state.myFeeds

  if (ctx.loading) return null

  ctx.loading = true
  if (refresh) {
    ctx.stale = false
  }

  try {
    const result = await dataSource.getMyFeeds({
      page: 1,
      pageSize: 100
    })

    if (result && result.code === 0) {
      const list = (result.data.list || []).map(formatFeed)
      const ids = []
      list.forEach(function (feed) {
        const saved = upsertFeed(feed)
        if (saved) ids.push(saved.id)
      })
      ctx.itemIds = ids
      ctx.loaded = true
      ctx.hasMore = !!result.data.hasMore
      emit(EVENTS.MY_FEEDS_CHANGED, {})
      return getMyFeedsView()
    }
    return null
  } finally {
    ctx.loading = false
  }
}

async function loadFeedDetail(feedId) {
  let result
  try {
    result = await dataSource.getFeedDetail(feedId)
  } catch (e) {
    const cached = state.feedsById[feedId]
    return cached ? Object.assign({}, cached) : null
  }

  if (result && result.code === 0 && result.data) {
    const formatted = formatFeed(result.data)
    const previous = state.feedsById[feedId]
    upsertFeed(formatted)
    const current = state.feedsById[feedId]
    const changed = !previous ||
      previous.likeCount !== current.likeCount ||
      previous.commentCount !== current.commentCount ||
      previous.isLiked !== current.isLiked ||
      previous.content !== current.content ||
      previous.images !== current.images
    if (changed) {
      emit(EVENTS.FEED_UPDATED, {
        id: feedId,
        changes: {
          isLiked: current.isLiked,
          likeCount: current.likeCount,
          commentCount: current.commentCount
        }
      })
    }
    return Object.assign({}, current)
  }

  const cached = state.feedsById[feedId]
  return cached ? Object.assign({}, cached) : null
}

async function loadComments(feedId, options) {
  options = options || {}
  const refresh = options.refresh === true
  const ctx = ensureCommentsContext(feedId)

  if (ctx.loading) return null
  if (!refresh && !ctx.hasMore) return null

  ctx.loading = true
  try {
    const page = refresh ? 1 : ctx.page
    const result = await dataSource.getComments(feedId, {
      page: page,
      pageSize: ctx.pageSize
    })

    if (result && result.code === 0) {
      const list = (result.data.list || []).map(formatComment)
      if (refresh) {
        ctx.items = list
        ctx.page = 2
      } else {
        const existing = new Set()
        ctx.items.forEach(function (c) { existing.add(c.id) })
        const deduped = list.filter(function (c) {
          if (existing.has(c.id)) return false
          existing.add(c.id)
          return true
        })
        ctx.items = ctx.items.concat(deduped)
        ctx.page = page + 1
      }
      ctx.total = result.data.total != null ? result.data.total : ctx.items.length
      ctx.hasMore = !!result.data.hasMore

      const feed = state.feedsById[feedId]
      if (feed && result.data.total != null && feed.commentCount !== result.data.total) {
        applyFeedChanges(feedId, { commentCount: result.data.total })
        emit(EVENTS.FEED_UPDATED, { id: feedId, changes: { commentCount: result.data.total } })
      }

      emit(EVENTS.COMMENTS_CHANGED, { feedId: feedId })
      return ctx.items
    }
    return null
  } finally {
    ctx.loading = false
  }
}

async function publishFeed(data) {
  const result = await dataSource.publishFeed(data)
  if (result && result.code === 0 && result.data) {
    const formatted = formatFeed(result.data)
    upsertFeed(formatted)
    state.feedList.stale = true
    state.myFeeds.stale = true
    state.stats.stale = true
    emit(EVENTS.FEED_LIST_CHANGED, { reason: 'publish' })
    emit(EVENTS.MY_FEEDS_CHANGED, { reason: 'publish' })
    emit(EVENTS.STATS_CHANGED, {})
    return formatted
  }
  return null
}

async function doToggleLike(feedId) {
  let feed = state.feedsById[feedId]
  if (!feed) {
    await loadFeedDetail(feedId)
    feed = state.feedsById[feedId]
  }
  if (!feed) return null

  const previousIsLiked = !!feed.isLiked
  const previousLikeCount = feed.likeCount || 0
  const optimisticIsLiked = !previousIsLiked
  const optimisticLikeCount = Math.max(0, previousLikeCount + (optimisticIsLiked ? 1 : -1))

  applyFeedChanges(feedId, {
    isLiked: optimisticIsLiked,
    likeCount: optimisticLikeCount
  })
  emit(EVENTS.FEED_UPDATED, {
    id: feedId,
    changes: { isLiked: optimisticIsLiked, likeCount: optimisticLikeCount }
  })

  try {
    const result = await dataSource.toggleLike(feedId, previousIsLiked)
    if (result && result.code === 0 && result.data) {
      const confirmed = {
        isLiked: result.data.isLiked != null ? result.data.isLiked : optimisticIsLiked,
        likeCount: result.data.likeCount != null ? result.data.likeCount : optimisticLikeCount
      }
      applyFeedChanges(feedId, confirmed)
      state.stats.stale = true
      emit(EVENTS.FEED_UPDATED, { id: feedId, changes: confirmed })
      emit(EVENTS.STATS_CHANGED, {})
      return confirmed
    }
    return { isLiked: optimisticIsLiked, likeCount: optimisticLikeCount }
  } catch (e) {
    const rollback = { isLiked: previousIsLiked, likeCount: previousLikeCount }
    applyFeedChanges(feedId, rollback)
    emit(EVENTS.FEED_UPDATED, { id: feedId, changes: rollback })
    throw e
  }
}

function toggleLike(feedId) {
  const prev = likeChains.get(feedId) || Promise.resolve()
  const next = prev.then(function () {
    return doToggleLike(feedId)
  }, function () {
    return doToggleLike(feedId)
  })
  likeChains.set(feedId, next)
  const cleanup = function () {
    if (likeChains.get(feedId) === next) {
      likeChains.delete(feedId)
    }
  }
  next.then(cleanup, cleanup)
  return next
}

async function addComment(feedId, content) {
  const author = getCurrentAuthor()
  const result = await dataSource.addComment(feedId, { content: content, author: author })

  if (result && result.code === 0 && result.data) {
    const comment = formatComment(result.data)
    const ctx = ensureCommentsContext(feedId)
    ctx.items.unshift(comment)
    ctx.total = (ctx.total || 0) + 1

    const feed = state.feedsById[feedId]
    if (feed) {
      const newCount = (feed.commentCount || 0) + 1
      applyFeedChanges(feedId, { commentCount: newCount })
      emit(EVENTS.FEED_UPDATED, { id: feedId, changes: { commentCount: newCount } })
    }

    state.stats.stale = true
    emit(EVENTS.COMMENTS_CHANGED, { feedId: feedId })
    emit(EVENTS.STATS_CHANGED, {})
    return comment
  }
  return null
}

async function loadUserStats(options) {
  options = options || {}
  const force = options.force === true
  if (!force && state.stats.loaded && !state.stats.stale) {
    return getCachedStats()
  }
  const result = await dataSource.getUserStats()
  if (result && result.code === 0 && result.data) {
    state.stats.feedCount = result.data.feedCount || 0
    state.stats.likeCount = result.data.likeCount || 0
    state.stats.followCount = result.data.followCount || 0
    state.stats.loaded = true
    state.stats.stale = false
    emit(EVENTS.STATS_CHANGED, {})
    return getCachedStats()
  }
  return getCachedStats()
}

function setCurrentUser(user) {
  state.currentUser = user || null
}

function reset() {
  state.feedsById = {}
  state.feedList = {
    itemIds: [],
    page: 1,
    pageSize: 10,
    hasMore: true,
    sportType: 0,
    loading: false,
    stale: true
  }
  state.myFeeds = {
    itemIds: [],
    loading: false,
    loaded: false,
    stale: true
  }
  state.comments = {}
  state.currentUser = null
  state.stats = {
    feedCount: 0,
    likeCount: 0,
    followCount: 0,
    loaded: false,
    stale: true
  }
  likeChains.clear()
  try {
    dataSource.reset()
  } catch (e) {
    // ignore
  }
  emit(EVENTS.RESET, {})
}

module.exports = {
  EVENTS: EVENTS,
  subscribe: subscribe,
  getFeed: getFeed,
  getFeedListView: getFeedListView,
  getMyFeedsView: getMyFeedsView,
  getCommentsView: getCommentsView,
  getFeedListState: getFeedListState,
  getMyFeedsState: getMyFeedsState,
  getCommentsState: getCommentsState,
  getCachedStats: getCachedStats,
  isFeedListStale: isFeedListStale,
  isMyFeedsStale: isMyFeedsStale,
  isStatsStale: isStatsStale,
  loadFeedList: loadFeedList,
  loadMyFeeds: loadMyFeeds,
  loadFeedDetail: loadFeedDetail,
  loadComments: loadComments,
  publishFeed: publishFeed,
  toggleLike: toggleLike,
  addComment: addComment,
  loadUserStats: loadUserStats,
  setCurrentUser: setCurrentUser,
  reset: reset
}
