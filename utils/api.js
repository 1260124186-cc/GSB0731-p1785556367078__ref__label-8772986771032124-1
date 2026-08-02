// utils/api.js - 真实后端接口封装
//
// 只做「请求路径 + 方法」的封装，不含任何模拟数据。
// 模拟数据在 utils/mock/mockBackend.js；由 utils/feedService.js 通过 USE_MOCK 决定调用哪一边。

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
  // 用户
  userLogin,
  getUserInfo,
  updateUserInfo,
  // 动态
  getFeedList,
  getFeedDetail,
  publishFeed,
  deleteFeed,
  likeFeed,
  unlikeFeed,
  // 评论
  getComments,
  addComment,
  deleteComment,
  // 上传
  uploadImage
}
