// utils/feed-store.js
// 动态模块的统一数据访问层与状态中心。
// 页面/组件只通过本模块读写动态数据，不直接操作 storage 或 api.js 的可变状态，
// 这样列表、详情、我的动态、个人中心看到的永远是同一份数据。
// 切换 USE_MOCK = false 即可接入真实后端，调用方无需改动。

const api = require('./api')
const bus = require('./event-bus')
const { relativeTime } = require('./util')

const USE_MOCK = true
const DEFAULT_PAGE_SIZE = 10
const COMMENT_PAGE_SIZE = 20

const EVENTS = {
  FEED_LIST_CHANGED: 'feed:list-changed',
  FEED_DETAIL_CHANGED: 'feed:detail-changed',
  FEED_DETAIL_LOADED: 'feed:detail-loaded',
  MY_FEEDS_CHANGED: 'feed:my-feeds-changed',
  USER_STATS_CHANGED: 'feed:user-stats-changed',
  RESET: 'feed:reset'
}

const initialState = () => ({
  lists: {},
  feedMap: {},
  commentMap: {},
  myFeedIds: [],
  sportType: 0
})

let state = initialState()
let inflightList = {}
const likingIds = {}
const detailInflight = {}
const detailLoadedAt = {}

function getAppSafe() {
  try {
    return getApp() || {}
  } catch (e) {
    return {}
  }
}

function getCurrentUser() {
  const app = getAppSafe()
  return (app && app.globalData && app.globalData.userInfo) || null
}

function decorateFeed(feed) {
  if (!feed) return null
  return {
    ...feed,
    createTimeText: relativeTime(feed.createTime)
  }
}

function decorateComment(comment) {
  if (!comment) return null
  return {
    ...comment,
    createTimeText: relativeTime(comment.createTime)
  }
}

function getListState(sportType) {
  const key = String(sportType || 0)
  if (!state.lists[key]) {
    state.lists[key] = {
      ids: [],
      page: 1,
      hasMore: true,
      loading: false,
      inited: false
    }
  }
  return state.lists[key]
}

function getCommentsState(feedId) {
  if (!state.commentMap[feedId]) {
    state.commentMap[feedId] = {
      // 分页加载到的服务端评论（mock 下为无状态生成的基础评论）
      loaded: [],
      // 本地刚发出、请求尚未返回的占位评论
      pending: [],
      // 本地已确认成功、但尚未进入无状态 mock 数据源的评论。
      // 刷新/重进详情时继续注入评论列表，直到真实后端回流后才移除。
      confirmed: [],
      // 下一页的页码（1-based）
      page: 1,
      hasMore: true,
      loading: false,
      inited: false,
      // 服务端权威总评论数，与已加载条数解耦
      total: 0
    }
  }
  return state.commentMap[feedId]
}

function mergeFeed(feed, meta) {
  if (!feed || !feed.id) return
  const prev = state.feedMap[feed.id]
  const next = { ...prev, ...feed }
  // 列表接口不返回 isMine，但"我的动态"已经标记过，不能被列表数据覆盖掉
  if (prev && prev.isMine && next.isMine === undefined) {
    next.isMine = true
  }
  if (meta && typeof meta === 'object') {
    Object.assign(next, meta)
  }
  state.feedMap[feed.id] = next
}

function isFullDetail(feed) {
  return !!(feed && feed._detailLoaded)
}

function emitFeedUpdated(feedId) {
  bus.emit(EVENTS.FEED_DETAIL_CHANGED, { id: feedId })
  bus.emit(EVENTS.FEED_LIST_CHANGED, { sportType: state.sportType })
  if (state.myFeedIds.indexOf(feedId) !== -1) {
    bus.emit(EVENTS.MY_FEEDS_CHANGED, {})
    bus.emit(EVENTS.USER_STATS_CHANGED, {})
  }
}

function invalidateAllLists() {
  Object.keys(state.lists).forEach(key => {
    state.lists[key] = {
      ids: [],
      page: 1,
      hasMore: true,
      loading: false,
      inited: false
    }
  })
}

// ==================== 订阅 API ====================

function subscribe(handler) {
  const offs = [
    bus.on(EVENTS.FEED_LIST_CHANGED, handler),
    bus.on(EVENTS.FEED_DETAIL_CHANGED, handler),
    bus.on(EVENTS.FEED_DETAIL_LOADED, handler),
    bus.on(EVENTS.MY_FEEDS_CHANGED, handler),
    bus.on(EVENTS.USER_STATS_CHANGED, handler),
    bus.on(EVENTS.RESET, handler)
  ]
  return () => offs.forEach(fn => fn && fn())
}

function onListChanged(handler) {
  return bus.on(EVENTS.FEED_LIST_CHANGED, handler)
}

function onMyFeedsChanged(handler) {
  return bus.on(EVENTS.MY_FEEDS_CHANGED, handler)
}

function onUserStatsChanged(handler) {
  return bus.on(EVENTS.USER_STATS_CHANGED, handler)
}

function onDetailChanged(handler) {
  return bus.on(EVENTS.FEED_DETAIL_CHANGED, handler)
}

function onDetailLoaded(handler) {
  return bus.on(EVENTS.FEED_DETAIL_LOADED, handler)
}

// ==================== 选择器 / 快照 ====================

function getSportType() {
  return state.sportType
}

function setSportType(sportType) {
  const next = Number(sportType) || 0
  if (next === state.sportType) return
  state.sportType = next
  bus.emit(EVENTS.FEED_LIST_CHANGED, { sportType: next })
}

function getFeedListSnapshot(sportType) {
  const list = getListState(sportType == null ? state.sportType : sportType)
  return {
    list: list.ids.map(id => decorateFeed(state.feedMap[id])).filter(Boolean),
    page: list.page,
    hasMore: list.hasMore,
    isLoading: list.loading,
    inited: list.inited,
    sportType: sportType == null ? state.sportType : sportType
  }
}

function getFeed(feedId) {
  return decorateFeed(state.feedMap[feedId])
}

function getCommentsSnapshot(feedId) {
  const c = getCommentsState(feedId)
  // 展示顺序：pending（发送中）→ confirmed（本地已确认）→ loaded（服务端/基础分页）
  const list = c.pending.concat(c.confirmed).concat(c.loaded).map(decorateComment)
  return {
    list,
    page: c.page,
    hasMore: c.hasMore,
    isLoading: c.loading,
    inited: c.inited,
    loadedCount: c.loaded.length,
    pendingCount: c.pending.length,
    confirmedCount: c.confirmed.length,
    total: c.total
  }
}

function getMyFeedsSnapshot() {
  return state.myFeedIds
    .map(id => decorateFeed(state.feedMap[id]))
    .filter(Boolean)
}

function getUserStats() {
  let likeCount = 0
  state.myFeedIds.forEach(id => {
    const feed = state.feedMap[id]
    if (feed) likeCount += feed.likeCount || 0
  })
  return {
    feedCount: state.myFeedIds.length,
    likeCount,
    followCount: 0
  }
}

// ==================== 动态列表 ====================

async function loadFeedList(options = {}) {
  const sportType = options.sportType == null ? state.sportType : options.sportType
  const reset = !!options.reset
  const pageSize = options.pageSize || DEFAULT_PAGE_SIZE
  const list = getListState(sportType)

  if (list.loading) return getFeedListSnapshot(sportType)
  if (!reset && !list.hasMore) return getFeedListSnapshot(sportType)

  const page = reset ? 1 : list.page
  const requestId = `${sportType}:${page}:${reset ? 1 : 0}`
  if (inflightList[requestId]) return inflightList[requestId]

  list.loading = true
  bus.emit(EVENTS.FEED_LIST_CHANGED, { sportType })

  const promise = (async () => {
    try {
      let result
      if (USE_MOCK) {
        const extra = state.myFeedIds
          .map(id => state.feedMap[id])
          .filter(Boolean)
        result = await api.mockGetFeedList(
          { page, pageSize, sportType },
          extra,
          state.feedMap
        )
      } else {
        result = await api.getFeedList({ page, pageSize, sportType })
      }

      if (result && result.code === 0 && result.data) {
        const incoming = result.data.list || []
        incoming.forEach(feed => {
          const prev = state.feedMap[feed.id]
          // 已经是完整详情（例如刚发布、或已经请求过详情）时，不要被列表摘要数据降级
          if (prev && prev._detailLoaded) {
            mergeFeed(feed, { _fromList: true })
          } else {
            mergeFeed(feed, { _fromList: true, _detailLoaded: false })
          }
        })

        const newIds = incoming.map(f => f.id).filter(Boolean)
        let ids
        if (reset) {
          ids = newIds
        } else {
          const seen = {}
          ids = []
          list.ids.concat(newIds).forEach(id => {
            if (!seen[id]) {
              seen[id] = true
              ids.push(id)
            }
          })
        }

        state.lists[String(sportType)] = {
          ...list,
          ids,
          page: page + 1,
          hasMore: !!result.data.hasMore,
          loading: false,
          inited: true
        }

        bus.emit(EVENTS.FEED_LIST_CHANGED, { sportType })
      } else {
        list.loading = false
        bus.emit(EVENTS.FEED_LIST_CHANGED, { sportType })
      }
    } catch (err) {
      console.error('[feed-store] loadFeedList failed:', err)
      list.loading = false
      bus.emit(EVENTS.FEED_LIST_CHANGED, { sportType })
      throw err
    } finally {
      delete inflightList[requestId]
    }
    return getFeedListSnapshot(sportType)
  })()

  inflightList[requestId] = promise
  return promise
}

function refreshFeedList(sportType) {
  return loadFeedList({ sportType, reset: true })
}

function loadMoreFeedList(sportType) {
  return loadFeedList({ sportType, reset: false })
}

function changeSportType(sportType) {
  setSportType(sportType)
  return loadFeedList({ sportType, reset: true })
}

// ==================== 动态详情 ====================

const DETAIL_STALE_MS = 60 * 1000

function fetchDetailFromServer(feedId) {
  if (USE_MOCK) {
    const cached = state.feedMap[feedId]
    return api.mockGetFeedDetail(feedId, cached)
  }
  return api.getFeedDetail(feedId)
}

function applyDetailResponse(feedId, data) {
  if (!data) return
  const prev = state.feedMap[feedId]
  const next = { ...prev, ...data, id: feedId, _detailLoaded: true }

  // 本地正在进行点赞的乐观更新时，保留本地交互态，避免服务端旧数据回滚。
  const hasPendingLike = !!likingIds[feedId]
  if (prev && hasPendingLike) {
    next.isLiked = prev.isLiked
    next.likeCount = prev.likeCount
  }

  // isMine 由"我的动态"或发布行为标记，详情接口一般不返回，不能被覆盖成 undefined
  if (prev && prev.isMine && next.isMine === undefined) {
    next.isMine = true
  }

  // 详情接口只更新"总评论数"这一口径，绝不因为 total 与已加载条数不同就清空列表。
  // 已加载的分页和 pending 占位由 loadComments / addComment 各自维护。
  if (typeof next.commentCount === 'number') {
    const c = state.commentMap[feedId]
    if (c) {
      c.total = next.commentCount
    }
  }

  state.feedMap[feedId] = next
  detailLoadedAt[feedId] = Date.now()
}

/**
 * 加载动态详情
 * - 命中缓存先同步返回（用于首屏快速渲染）
 * - 同时/随后向服务端拉取完整详情，补齐 location、完整正文等列表接口没有的字段
 * - 保留本地乐观更新产生的 isLiked / likeCount / commentCount，避免服务端旧数据回滚用户操作
 *
 * @param {string} feedId
 * @param {Object} [options]
 * @param {boolean} [options.force=false] 强制刷新详情（忽略最近一次成功请求）
 * @returns {Promise<Object>} 完整详情（含 createTimeText）
 */
async function loadFeedDetail(feedId, options = {}) {
  if (!feedId) return null

  const force = !!options.force
  const cached = state.feedMap[feedId]

  // 1) 先处理本地缓存（我的动态默认补一个 location）
  if (cached && cached.isMine && !cached.location) {
    state.feedMap[feedId] = { ...cached, location: '当前位置' }
  }
  if (cached) {
    bus.emit(EVENTS.FEED_DETAIL_CHANGED, { id: feedId })
  }

  // 2) 复用进行中的详情请求，避免短时间内并发打多次
  if (detailInflight[feedId]) return detailInflight[feedId]

  // 3) 如果已经有完整详情且未过期，非强制刷新就不再打详情接口
  const loadedAt = detailLoadedAt[feedId] || 0
  if (cached && isFullDetail(cached) && !force && Date.now() - loadedAt < DETAIL_STALE_MS) {
    return getFeed(feedId)
  }

  const promise = (async () => {
    try {
      const result = await fetchDetailFromServer(feedId)
      if (result && result.code === 0 && result.data) {
        applyDetailResponse(feedId, result.data)
        bus.emit(EVENTS.FEED_DETAIL_CHANGED, { id: feedId })
        bus.emit(EVENTS.FEED_DETAIL_LOADED, { id: feedId })
        return getFeed(feedId)
      }
      if (cached) return getFeed(feedId)
      return null
    } catch (err) {
      console.error('[feed-store] loadFeedDetail failed:', err)
      if (cached) return getFeed(feedId)
      throw err
    } finally {
      delete detailInflight[feedId]
    }
  })()

  detailInflight[feedId] = promise
  return promise
}

// ==================== 评论 ====================

function generateClientTempId() {
  return 'pending_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9)
}

/**
 * 判断一条服务端返回的评论是否对应某个本地 pending 占位。
 * 优先按 clientTempId 精确匹配；后端若不透传，则用 作者+内容+时间窗(10分钟) 兜底。
 */
function matchPendingComment(pending, serverComment) {
  if (!pending || !serverComment) return false
  if (serverComment.clientTempId && pending.clientTempId === serverComment.clientTempId) {
    return true
  }
  const sameAuthor = pending.author && serverComment.author &&
    pending.author.userId === serverComment.author.userId
  const sameContent = (pending.content || '').trim() === (serverComment.content || '').trim()
  if (sameAuthor && sameContent) {
    const dt = Math.abs((pending.createTime || 0) - (serverComment.createTime || 0))
    if (dt <= 10 * 60 * 1000) return true
  }
  return false
}

async function loadComments(feedId, options = {}) {
  const reset = !!options.reset
  const pageSize = options.pageSize || COMMENT_PAGE_SIZE
  const c = getCommentsState(feedId)

  if (c.loading) return getCommentsSnapshot(feedId)
  if (!reset && !c.hasMore) return getCommentsSnapshot(feedId)

  // 如果 feed 尚未加载且详情请求正在进行中，等它返回再拉评论，
  // 这样 mock 模式下能拿到正确的 commentCount 作为 total 初值。
  if (detailInflight[feedId]) {
    try {
      await detailInflight[feedId]
    } catch (e) {}
  }

  const page = reset ? 1 : c.page
  c.loading = true
  bus.emit(EVENTS.FEED_DETAIL_CHANGED, { id: feedId })

  try {
    let result
    if (USE_MOCK) {
      const feed = state.feedMap[feedId]
      // mock 用 feedMap 里的 commentCount 作为 total；真实接口以后端返回的 total 为准
      const total = feed && typeof feed.commentCount === 'number' ? feed.commentCount : c.total
      // 把本地 pending + confirmed 的评论都注入给无状态 mock，让它们在刷新/重进时继续出现在列表里
      const localComments = c.pending.concat(c.confirmed)
      result = await api.mockGetComments(feedId, {
        page,
        pageSize,
        total,
        realComments: localComments
      })
    } else {
      result = await api.getComments(feedId, { page, pageSize })
    }

    if (result && result.code === 0 && result.data) {
      const incoming = result.data.list || []

      // 1) 用服务端回流数据替换匹配的 pending 占位；未匹配的 pending 继续保留
      const remainingPending = []
      const matchedServerIds = {}
      c.pending.forEach(p => {
        const matched = incoming.find(srv => matchPendingComment(p, srv))
        if (matched) {
          matchedServerIds[matched.id] = true
        } else {
          remainingPending.push(p)
        }
      })
      c.pending = remainingPending

      // 2) 真实后端模式下，分页结果回流了某条 confirmed 评论，说明它已进入服务端数据源，
      //    从 confirmed 移除（避免重复显示）；mock 模式下 confirmed 永远保留，因为 mock 无状态。
      if (!USE_MOCK) {
        c.confirmed = c.confirmed.filter(cmt => {
          return !incoming.some(srv => matchPendingComment(cmt, srv))
        })
      }

      // 3) 合并 loaded：reset 时清空已加载列表，否则追加；去重
      //    pending/confirmed 已注入 mock 返回结果，这里通过 matchedServerIds 和
      //    内容匹配跳过它们，避免 loaded 里出现重复。
      const localIds = {}
      c.pending.forEach(p => { localIds[p.id] = true })
      c.confirmed.forEach(p => { localIds[p.id] = true })
      c.confirmed.forEach(p => {
        if (p.clientTempId) localIds[p.clientTempId] = true
      })

      let nextLoaded
      if (reset) {
        nextLoaded = []
      } else {
        nextLoaded = c.loaded.slice()
      }
      incoming.forEach(comment => {
        if (matchedServerIds[comment.id]) return
        if (localIds[comment.id]) return
        if (nextLoaded.some(r => r.id === comment.id)) return
        // mock 会把 confirmed 评论原样返回，它们带 clientTempId，需要跳过
        if (comment.clientTempId && c.confirmed.some(cc => cc.clientTempId === comment.clientTempId)) return
        nextLoaded.push(comment)
      })

      c.loaded = nextLoaded
      c.page = page + 1
      c.hasMore = !!result.data.hasMore
      if (typeof result.data.total === 'number') {
        c.total = result.data.total
      }
      c.loading = false
      c.inited = true

      bus.emit(EVENTS.FEED_DETAIL_CHANGED, { id: feedId })
    } else {
      c.loading = false
      bus.emit(EVENTS.FEED_DETAIL_CHANGED, { id: feedId })
    }
  } catch (err) {
    console.error('[feed-store] loadComments failed:', err)
    c.loading = false
    bus.emit(EVENTS.FEED_DETAIL_CHANGED, { id: feedId })
    throw err
  }

  return getCommentsSnapshot(feedId)
}

function refreshComments(feedId) {
  return loadComments(feedId, { reset: true })
}

async function addComment(feedId, content) {
  if (!feedId || !content || !content.trim()) {
    throw new Error('评论内容不能为空')
  }

  const c = getCommentsState(feedId)
  const currentUser = getCurrentUser() || {
    userId: 'user_current',
    nickName: '我',
    avatarUrl: '/images/default-avatar.png'
  }
  const clientTempId = generateClientTempId()
  const now = Date.now()

  // 1) 先乐观插入一条 pending 占位，UI 立即看到自己发的评论
  const placeholder = {
    id: clientTempId,
    clientTempId,
    content: content.trim(),
    author: currentUser,
    createTime: now,
    _pending: true
  }
  c.pending.unshift(placeholder)

  // 2) 同步累加 total 和 feed.commentCount（乐观更新）
  c.total = (c.total || 0) + 1
  const feed = state.feedMap[feedId]
  if (feed) {
    state.feedMap[feedId] = {
      ...feed,
      commentCount: (feed.commentCount || 0) + 1
    }
  } else {
    mergeFeed({ id: feedId, commentCount: 1 })
  }

  bus.emit(EVENTS.FEED_DETAIL_CHANGED, { id: feedId })
  bus.emit(EVENTS.FEED_LIST_CHANGED, { sportType: state.sportType })
  if (state.myFeedIds.indexOf(feedId) !== -1) {
    bus.emit(EVENTS.MY_FEEDS_CHANGED, {})
    bus.emit(EVENTS.USER_STATS_CHANGED, {})
  }

  // 3) 再发请求；成功后用服务端返回的真实评论替换占位
  try {
    let result
    if (USE_MOCK) {
      result = await api.mockAddComment(feedId, { content: content.trim() }, currentUser)
    } else {
      result = await api.addComment(feedId, {
        content: content.trim(),
        clientTempId
      })
    }

    if (result && result.code === 0 && result.data) {
      const serverComment = {
        ...result.data,
        clientTempId
      }
      // 从 pending 中移除占位，把评论放入 confirmed 桶。
      // confirmed 中的评论在刷新/重进时会继续注入 mock 评论列表，
      // 直到真实后端分页结果回流这条评论后才会被移除。
      c.pending = c.pending.filter(p => p.clientTempId !== clientTempId)
      if (!c.confirmed.some(r => r.id === serverComment.id) &&
          !c.confirmed.some(r => r.clientTempId === clientTempId)) {
        c.confirmed.unshift(serverComment)
      }
      // 以服务端返回的 total 为准校正
      if (typeof result.data.total === 'number') {
        c.total = result.data.total
      }

      bus.emit(EVENTS.FEED_DETAIL_CHANGED, { id: feedId })
      bus.emit(EVENTS.FEED_LIST_CHANGED, { sportType: state.sportType })
      if (state.myFeedIds.indexOf(feedId) !== -1) {
        bus.emit(EVENTS.MY_FEEDS_CHANGED, {})
        bus.emit(EVENTS.USER_STATS_CHANGED, {})
      }
      return decorateComment(serverComment)
    }
    throw new Error('评论失败')
  } catch (err) {
    // 失败：移除占位，回滚 total 和 commentCount
    c.pending = c.pending.filter(p => p.clientTempId !== clientTempId)
    c.total = Math.max(0, (c.total || 1) - 1)
    const latest = state.feedMap[feedId]
    if (latest) {
      state.feedMap[feedId] = {
        ...latest,
        commentCount: Math.max(0, (latest.commentCount || 1) - 1)
      }
    }
    bus.emit(EVENTS.FEED_DETAIL_CHANGED, { id: feedId })
    bus.emit(EVENTS.FEED_LIST_CHANGED, { sportType: state.sportType })
    throw err
  }
}

// ==================== 点赞 ====================

async function toggleLike(feedId) {
  const feed = state.feedMap[feedId]
  if (!feed) {
    await loadFeedDetail(feedId)
    return toggleLike(feedId)
  }
  if (likingIds[feedId]) return getFeed(feedId)
  likingIds[feedId] = true

  const prevLiked = !!feed.isLiked
  const prevCount = feed.likeCount || 0

  state.feedMap[feedId] = {
    ...feed,
    isLiked: !prevLiked,
    likeCount: prevLiked ? Math.max(0, prevCount - 1) : prevCount + 1
  }
  emitFeedUpdated(feedId)

  try {
    let result
    if (USE_MOCK) {
      result = await api.mockToggleLike(feedId, prevLiked)
    } else if (prevLiked) {
      result = await api.unlikeFeed(feedId)
    } else {
      result = await api.likeFeed(feedId)
    }

    if (result && result.code === 0 && result.data && typeof result.data.isLiked === 'boolean') {
      const latest = state.feedMap[feedId]
      state.feedMap[feedId] = {
        ...latest,
        isLiked: result.data.isLiked
      }
      emitFeedUpdated(feedId)
    }
    return getFeed(feedId)
  } catch (err) {
    state.feedMap[feedId] = {
      ...state.feedMap[feedId],
      isLiked: prevLiked,
      likeCount: prevCount
    }
    emitFeedUpdated(feedId)
    console.error('[feed-store] toggleLike failed:', err)
    throw err
  } finally {
    delete likingIds[feedId]
  }
}

// ==================== 发布动态 ====================

async function publishFeed(data) {
  let result
  if (USE_MOCK) {
    result = await api.mockPublishFeed(data)
  } else {
    result = await api.publishFeed(data)
  }

  if (result && result.code === 0 && result.data) {
    const newFeed = { ...result.data, isMine: true, _detailLoaded: true, _fromList: false }
    mergeFeed(newFeed)
    if (state.myFeedIds.indexOf(newFeed.id) === -1) {
      state.myFeedIds.unshift(newFeed.id)
    }
    detailLoadedAt[newFeed.id] = Date.now()

    invalidateAllLists()

    bus.emit(EVENTS.MY_FEEDS_CHANGED, {})
    bus.emit(EVENTS.USER_STATS_CHANGED, {})
    bus.emit(EVENTS.FEED_LIST_CHANGED, { sportType: state.sportType })

    return getFeed(newFeed.id)
  }

  throw new Error('发布失败')
}

// ==================== 我的动态 / 用户统计 ====================

async function loadMyFeeds() {
  if (USE_MOCK) {
    bus.emit(EVENTS.MY_FEEDS_CHANGED, {})
    bus.emit(EVENTS.USER_STATS_CHANGED, {})
    return getMyFeedsSnapshot()
  }

  try {
    const result = await api.getFeedList({ mine: 1, page: 1, pageSize: 100 })
    if (result && result.code === 0 && result.data) {
      const list = result.data.list || []
      const ids = []
      list.forEach(feed => {
        mergeFeed({ ...feed, isMine: true })
        ids.push(feed.id)
      })
      state.myFeedIds = ids
      bus.emit(EVENTS.MY_FEEDS_CHANGED, {})
      bus.emit(EVENTS.USER_STATS_CHANGED, {})
    }
  } catch (err) {
    console.error('[feed-store] loadMyFeeds failed:', err)
    throw err
  }
  return getMyFeedsSnapshot()
}

// ==================== 重置（退出登录时调用） ====================

function reset() {
  state = initialState()
  inflightList = {}
  Object.keys(detailInflight).forEach(k => delete detailInflight[k])
  Object.keys(detailLoadedAt).forEach(k => delete detailLoadedAt[k])
  Object.keys(likingIds).forEach(k => delete likingIds[k])
  try {
    wx.removeStorageSync('currentFeedDetail')
    wx.removeStorageSync('needRefreshFeed')
    wx.removeStorageSync('needSyncFeedData')
    wx.removeStorageSync('feedDetailChanged')
  } catch (e) {}
  bus.emit(EVENTS.RESET, {})
}

module.exports = {
  EVENTS,
  USE_MOCK,

  subscribe,
  onListChanged,
  onMyFeedsChanged,
  onUserStatsChanged,
  onDetailChanged,
  onDetailLoaded,

  getSportType,
  setSportType,
  getFeedListSnapshot,
  getFeed,
  getCommentsSnapshot,
  getMyFeedsSnapshot,
  getUserStats,

  loadFeedList,
  refreshFeedList,
  loadMoreFeedList,
  changeSportType,
  loadFeedDetail,

  loadComments,
  refreshComments,
  addComment,

  toggleLike,
  publishFeed,
  loadMyFeeds,

  reset
}
