// utils/feedStore.js - 动态数据访问与状态管理层
//
// 页面的唯一动态数据入口，职责：
// 1. 统一对接后端接口：USE_MOCK 为 true 时使用模拟数据（utils/mockApi.js），
//    接入真实后端后改为 false 即切换到 utils/api.js，页面代码无需改动
// 2. 单一数据源：以 feedId 为键维护动态的权威状态（点赞数、评论数、点赞状态），
//    动态列表、详情页、我的动态、个人中心共享同一份数据
// 3. 变更通知：listVersion 表示动态集合结构变化（发布/清空），dataVersion 表示
//    动态字段变化（点赞/评论）。页面记录已见版本号，在 onShow 对比后决定整体刷新
//    还是就地同步，取代 Storage 里的刷新标记与详情变更标记
// 4. 分页器：封装页码、hasMore、防重复加载，refresh 会使进行中的 loadMore 结果失效
// 5. 会话代次：session 在退出登录 / 切换账号时递增，所有在途请求（含读与写）
//    的结果在返回时一并作废，旧会话的数据永远不会写回缓存
// 6. 用户动态读取：并发请求合并共享，且校验请求期间的 listVersion，
//    同一会话内发布/清空前的旧响应同样不能覆盖新状态的缓存快照

const api = require('./api')
const mockApi = require('./mockApi')

// 是否使用模拟数据。接入真实后端时改为 false 即可
const USE_MOCK = true

// 后端接口适配层：mock 与真实接口保持相同的方法签名
const backend = USE_MOCK ? {
  getFeedList: mockApi.getFeedList,
  getFeedDetail: mockApi.getFeedDetail,
  getComments: mockApi.getComments,
  publishFeed: mockApi.publishFeed,
  toggleLike: mockApi.toggleLike,
  addComment: mockApi.addComment,
  getUserFeeds: mockApi.getUserFeeds,
  resetUserData: mockApi.resetUserData
} : {
  getFeedList: api.getFeedList,
  getFeedDetail: api.getFeedDetail,
  getComments: api.getComments,
  publishFeed: api.publishFeed,
  toggleLike: (feedId, isLiked) => (isLiked ? api.unlikeFeed(feedId) : api.likeFeed(feedId)),
  addComment: api.addComment,
  getUserFeeds: (params) => api.getUserFeedList(params),
  resetUserData: null // 真实后端的数据在服务端，退出登录无需清理
}

// ==================== 状态 ====================

const state = {
  feeds: {},      // feedId -> 动态权威数据
  session: 0,     // 会话代次（退出登录 / 切换账号时递增，在途请求结果随之作废）
  listVersion: 0, // 动态集合结构版本（发布新动态 / 清空数据时递增）
  dataVersion: 0  // 动态字段版本（点赞 / 评论数变化时递增）
}

function getListVersion() {
  return state.listVersion
}

function getDataVersion() {
  return state.dataVersion
}

function touchList() {
  state.listVersion++
  state.dataVersion++
}

function touchData() {
  state.dataVersion++
}

// 列表/详情接口返回的数据写入缓存，作为各页面同步的依据。
// keepInteractive 用于"拉取期间发生了点赞/评论变更"的场景：
// 响应是变更前的旧快照，互动字段（点赞状态、点赞数、评论数）以缓存中的本地状态为准
function cacheFeeds(list, { keepInteractive = false } = {}) {
  list.forEach(feed => {
    if (!feed || !feed.id) return
    const cached = state.feeds[feed.id]
    if (keepInteractive && cached) {
      const { isLiked, likeCount, commentCount } = cached
      state.feeds[feed.id] = { ...feed, isLiked, likeCount, commentCount }
    } else {
      state.feeds[feed.id] = { ...cached, ...feed }
    }
  })
}

// 同步读取缓存中的动态（从列表进入详情时可立即展示）
function getFeed(feedId) {
  return state.feeds[feedId] || null
}

// 判断请求发出后会话是否已变更（退出登录 / 切换账号），变更则结果作废
function isStaleSession(session) {
  return session !== state.session
}

// ==================== 分页器 ====================

function createPager({ pageSize, fetchPage }) {
  let page = 1
  let hasMore = true
  let loading = false
  let generation = 0 // 代次令牌：refresh 递增后代，使进行中的旧请求结果失效
  let total = 0 // 后端返回的总条数（权威值）

  return {
    get hasMore() { return hasMore },
    get loading() { return loading },
    get total() { return total },

    // 刷新（回到第一页）。进行中的 loadMore 结果会被丢弃
    async refresh() {
      const gen = ++generation
      loading = true
      try {
        const result = await fetchPage({ page: 1, pageSize })
        if (gen !== generation || !result) return null // 已被更新的请求取代或会话失效
        page = 2
        hasMore = result.hasMore
        if (typeof result.total === 'number') total = result.total
        return result.list
      } finally {
        if (gen === generation) loading = false
      }
    },

    // 加载下一页。加载中或没有更多时直接忽略，防止重复加载
    async loadMore() {
      if (loading || !hasMore) return null
      const gen = generation
      loading = true
      try {
        const result = await fetchPage({ page, pageSize })
        if (gen !== generation || !result) return null // 期间发生了 refresh 或会话失效，结果作废
        page += 1
        hasMore = result.hasMore
        if (typeof result.total === 'number') total = result.total
        return result.list
      } finally {
        if (gen === generation) loading = false
      }
    }
  }
}

/**
 * 创建动态列表分页器
 * sportType 在创建时绑定，切换运动类型时重新创建分页器即可实现页码重置
 */
function createFeedPager({ sportType = 0, pageSize = 10 } = {}) {
  return createPager({
    pageSize,
    fetchPage: async ({ page, pageSize }) => {
      const session = state.session
      const versionBefore = state.dataVersion
      const res = await backend.getFeedList({
        page,
        pageSize,
        sportType: sportType || undefined
      })
      if (isStaleSession(session)) return null // 会话已结束，结果作废
      // 拉取期间有点赞/评论变更时，响应中的互动数据是旧快照，保留本地状态
      cacheFeeds(res.data.list, { keepInteractive: state.dataVersion !== versionBefore })
      return res.data
    }
  })
}

/**
 * 创建评论列表分页器
 */
function createCommentPager(feedId, { pageSize = 20 } = {}) {
  return createPager({
    pageSize,
    fetchPage: async ({ page, pageSize }) => {
      const session = state.session
      const res = await backend.getComments(feedId, { page, pageSize })
      if (isStaleSession(session)) return null // 会话已结束，结果作废
      return res.data
    }
  })
}

// ==================== 数据读取 ====================

/**
 * 获取动态详情（写入缓存后返回权威数据）
 * 拉取期间用户已点赞/评论时，互动字段保留本地状态，不会被旧快照覆盖；
 * 会话失效时返回 null，结果作废
 */
async function fetchFeedDetail(feedId) {
  const session = state.session
  const versionBefore = state.dataVersion
  const res = await backend.getFeedDetail(feedId)
  if (isStaleSession(session)) return null
  cacheFeeds([res.data], { keepInteractive: state.dataVersion !== versionBefore })
  return state.feeds[feedId]
}

/**
 * 获取当前用户发布的动态列表
 * 返回缓存中解析后的最新权威对象（而非接口快照）。
 * 并发调用共享同一个进行中的请求（请求合并），个人中心的动态与统计
 * 因此始终读到同一份快照；请求期间发生发布/清空（listVersion 变化）时，
 * 响应视为旧快照作废返回 null；会话失效时同样返回 null。
 * 在途请求随会话绑定：退出登录/切换账号时立即失效（见 beginSession/clearAll），
 * 新会话不会复用旧 Promise，而是重新发起请求
 */
let userFeedsRequest = null

function fetchUserFeeds() {
  if (userFeedsRequest) {
    return userFeedsRequest
  }

  const request = (async () => {
    const session = state.session
    const listVersionBefore = state.listVersion
    const versionBefore = state.dataVersion
    try {
      const res = await backend.getUserFeeds()
      // 会话已结束，或请求期间动态集合发生变化（发布/清空）：响应是旧快照，作废
      if (isStaleSession(session) || state.listVersion !== listVersionBefore) {
        return null
      }
      // 拉取期间有点赞/评论变更时，响应中的互动数据是旧快照，保留本地状态
      cacheFeeds(res.data.list, { keepInteractive: state.dataVersion !== versionBefore })
      return res.data.list.map(feed => state.feeds[feed.id] || feed)
    } finally {
      // 只清掉自己：会话切换后，新会话的请求可能已占据该位置
      if (userFeedsRequest === request) {
        userFeedsRequest = null
      }
    }
  })()

  userFeedsRequest = request
  return request
}

/**
 * 获取用户动态统计（动态数、获赞数）。会话失效时返回 null
 */
async function fetchUserStats() {
  const list = await fetchUserFeeds()
  if (!list) return null
  let likeCount = 0
  list.forEach(feed => {
    likeCount += feed.likeCount || 0
  })
  return {
    feedCount: list.length,
    likeCount,
    followCount: 0
  }
}

// ==================== 数据写入 ====================

/**
 * 发布动态。成功后动态集合结构变化，各列表页通过 listVersion 感知并刷新；
 * 会话失效时返回 null，结果作废
 */
async function publishFeed(data) {
  const session = state.session
  const res = await backend.publishFeed(data)
  if (isStaleSession(session)) return null
  cacheFeeds([res.data])
  touchList()
  return res.data
}

/**
 * 点赞/取消点赞。返回权威的最新动态数据；会话失效时返回 null，结果作废
 */
async function toggleLike(feedId, currentIsLiked) {
  const session = state.session
  const res = await backend.toggleLike(feedId, currentIsLiked)
  if (isStaleSession(session)) return null
  const cached = state.feeds[feedId]
  const serverData = res.data || {}

  const isLiked = typeof serverData.isLiked === 'boolean' ? serverData.isLiked : !currentIsLiked
  let likeCount = serverData.likeCount
  if (typeof likeCount !== 'number') {
    // 真实接口未返回总数时按本地状态推算
    const base = cached ? cached.likeCount || 0 : 0
    const unchanged = cached ? cached.isLiked === isLiked : false
    likeCount = unchanged ? base : Math.max(0, base + (isLiked ? 1 : -1))
  }

  state.feeds[feedId] = { ...(cached || { id: feedId }), isLiked, likeCount }
  touchData()
  return state.feeds[feedId]
}

/**
 * 发表评论。返回 { comment, commentCount }，commentCount 为权威的最新评论总数；
 * 会话失效时返回 null，结果作废
 */
async function addComment(feedId, data) {
  const session = state.session
  const res = await backend.addComment(feedId, data)
  if (isStaleSession(session)) return null
  const payload = res.data || {}

  const comment = payload.comment || payload
  let commentCount = payload.commentCount
  if (typeof commentCount !== 'number') {
    // 真实接口未返回总数时按本地状态推算
    commentCount = state.feeds[feedId] ? (state.feeds[feedId].commentCount || 0) + 1 : 1
  }

  if (state.feeds[feedId]) {
    state.feeds[feedId].commentCount = commentCount
  }
  touchData()
  return { comment, commentCount }
}

/**
 * 以后端返回的评论总数为准校正动态的评论数（详情页加载评论时调用）。
 * 保证详情页与列表页展示的是同一个权威数字；仅在有变化时递增版本号
 */
function syncCommentCount(feedId, commentCount) {
  const cached = state.feeds[feedId]
  if (cached && typeof commentCount === 'number' && cached.commentCount !== commentCount) {
    cached.commentCount = commentCount
    touchData()
  }
}

/**
 * 开启新会话（登录 / 切换账号时调用）：
 * 递增会话代次，使所有在途请求结果作废；旧会话的用户动态在途请求立即失效，
 * 新会话会重新发起请求；清掉旧会话残留的缓存
 */
function beginSession() {
  state.session++
  userFeedsRequest = null
  if (Object.keys(state.feeds).length > 0) {
    state.feeds = {}
    touchList()
  }
}

/**
 * 清空全部动态数据（退出登录 / 令牌过期时调用）：
 * 递增会话代次使在途请求结果作废，旧会话的用户动态在途请求立即失效，
 * 各列表页通过 listVersion 感知并刷新
 */
function clearAll() {
  state.session++
  userFeedsRequest = null
  state.feeds = {}
  if (backend.resetUserData) {
    backend.resetUserData()
  }
  touchList()
}

module.exports = {
  USE_MOCK,
  getListVersion,
  getDataVersion,
  getFeed,
  createFeedPager,
  createCommentPager,
  fetchFeedDetail,
  fetchUserFeeds,
  fetchUserStats,
  publishFeed,
  toggleLike,
  addComment,
  syncCommentCount,
  beginSession,
  clearAll
}
