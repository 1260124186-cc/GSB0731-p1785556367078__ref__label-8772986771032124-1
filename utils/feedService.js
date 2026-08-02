// utils/feedService.js - 动态数据访问层
//
// 页面与 store 只依赖这一层，不直接感知“数据来自 mock 还是真实后端”。
// 切换真实后端：把 USE_MOCK 改为 false，真实接口封装见 utils/api.js。
//
// 约定：每个方法都返回 Promise，resolve 出「已拆包」的业务数据（后端响应里的 data），
// 失败时 reject 出错误，避免每个页面重复判断 result.code。

const mockBackend = require('./mock/mockBackend')
const api = require('./api')

// 数据源开关：true = 使用内置模拟数据，false = 调用真实后端接口
const USE_MOCK = true

/**
 * 统一拆包：只有 code 为 0/200 才算成功
 */
function unwrap(res) {
  if (res && (res.code === 0 || res.code === 200)) {
    return res.data
  }
  const err = new Error((res && res.message) || '请求失败')
  err.response = res
  return Promise.reject(err)
}

function callWith(mockFn, realFn) {
  return Promise.resolve(USE_MOCK ? mockFn() : realFn()).then(unwrap)
}

/**
 * 获取动态列表
 * @returns {Promise<{list, total, hasMore}>}
 */
function fetchFeedList(params) {
  return callWith(
    () => mockBackend.getFeedList(params),
    () => api.getFeedList(params)
  )
}

/**
 * 获取动态详情
 * @returns {Promise<Object>} 动态实体
 */
function fetchFeedDetail(feedId) {
  return callWith(
    () => mockBackend.getFeedDetail(feedId),
    () => api.getFeedDetail(feedId)
  )
}

/**
 * 获取评论列表
 * @returns {Promise<{list, total, hasMore}>}
 */
function fetchComments(feedId, params) {
  return callWith(
    () => mockBackend.getComments(feedId, params),
    () => api.getComments(feedId, params)
  )
}

/**
 * 发布动态
 * @returns {Promise<Object>} 新动态实体
 */
function publishFeed(data) {
  return callWith(
    () => mockBackend.publishFeed(data),
    () => api.publishFeed(data)
  )
}

/**
 * 点赞 / 取消点赞
 * @returns {Promise<{isLiked, likeCount}>} 服务端权威值
 */
function toggleLike(feedId, isLiked) {
  return callWith(
    () => mockBackend.toggleLike(feedId),
    () => (isLiked ? api.unlikeFeed(feedId) : api.likeFeed(feedId))
  )
}

/**
 * 发表评论
 * @returns {Promise<{comment, commentCount}>} 新评论与服务端权威评论数
 */
function addComment(feedId, data) {
  return callWith(
    () => mockBackend.addComment(feedId, data),
    () => api.addComment(feedId, data)
  )
}

/**
 * 获取当前用户发布的动态
 * @returns {Promise<{list}>}
 */
function fetchUserFeeds() {
  return callWith(
    () => mockBackend.getUserFeeds(),
    () => api.getFeedList({ mine: true })
  )
}

/**
 * 退出登录时清理用户数据（真实后端下无需本地清理）
 */
function clearUserData() {
  if (USE_MOCK) {
    mockBackend.clearUserData()
  }
}

module.exports = {
  USE_MOCK,
  fetchFeedList,
  fetchFeedDetail,
  fetchComments,
  publishFeed,
  toggleLike,
  addComment,
  fetchUserFeeds,
  clearUserData
}
