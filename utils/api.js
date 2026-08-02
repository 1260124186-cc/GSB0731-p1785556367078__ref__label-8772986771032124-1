// utils/api.js - 真实后端 API 接口封装
//
// 页面不直接调用本模块，统一经由 utils/feedStore.js 访问。
// 当前项目使用模拟数据（utils/mockApi.js），接入真实后端时将
// feedStore.js 中的 USE_MOCK 置为 false，本模块即生效。

const { get, post, put, del, upload } = require('./request')

// ==================== 用户相关接口 ====================

/**
 * 用户登录
 */
function userLogin(data) {
  return post('/api/user/login', data, { needAuth: false })
}

/**
 * 获取用户信息
 */
function getUserInfo(userId) {
  return get(`/api/user/${userId}`)
}

/**
 * 更新用户信息
 */
function updateUserInfo(data) {
  return put('/api/user/profile', data)
}

// ==================== 动态相关接口 ====================

/**
 * 获取动态列表
 * @param {Object} params 查询参数
 * @param {number} params.page 页码
 * @param {number} params.pageSize 每页数量
 * @param {number} params.sportType 运动类型筛选
 */
function getFeedList(params) {
  return get('/api/feed/list', params)
}

/**
 * 获取动态详情
 */
function getFeedDetail(feedId) {
  return get(`/api/feed/${feedId}`)
}

/**
 * 发布动态
 */
function publishFeed(data) {
  return post('/api/feed/publish', data)
}

/**
 * 删除动态
 */
function deleteFeed(feedId) {
  return del(`/api/feed/${feedId}`)
}

/**
 * 点赞动态
 */
function likeFeed(feedId) {
  return post(`/api/feed/${feedId}/like`)
}

/**
 * 取消点赞
 */
function unlikeFeed(feedId) {
  return del(`/api/feed/${feedId}/like`)
}

/**
 * 获取当前用户发布的动态列表
 */
function getUserFeedList(params) {
  return get('/api/user/feeds', params)
}

// ==================== 评论相关接口 ====================

/**
 * 获取评论列表
 */
function getComments(feedId, params) {
  return get(`/api/feed/${feedId}/comments`, params)
}

/**
 * 发表评论
 */
function addComment(feedId, data) {
  return post(`/api/feed/${feedId}/comments`, data)
}

/**
 * 删除评论
 */
function deleteComment(feedId, commentId) {
  return del(`/api/feed/${feedId}/comments/${commentId}`)
}

// ==================== 文件上传接口 ====================

/**
 * 上传图片
 */
function uploadImage(filePath) {
  return upload('/api/upload/image', filePath)
}

module.exports = {
  userLogin,
  getUserInfo,
  updateUserInfo,
  getFeedList,
  getFeedDetail,
  publishFeed,
  deleteFeed,
  likeFeed,
  unlikeFeed,
  getUserFeedList,
  getComments,
  addComment,
  deleteComment,
  uploadImage
}
