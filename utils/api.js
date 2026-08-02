// utils/api.js - 真实后端接口定义
// 所有方法返回 Promise，对接真实后端时使用。
// 模拟数据逻辑已迁移至 mock-data.js，由 data-source.js 统一切换。

const { get, post, put, del, upload } = require('./request')

// ==================== 用户相关接口 ====================

function userLogin(data) {
  return post('/api/user/login', data, { needAuth: false })
}

function getUserInfo(userId) {
  return get(`/api/user/${userId}`)
}

function updateUserInfo(data) {
  return put('/api/user/profile', data)
}

function getUserStats() {
  return get('/api/user/stats')
}

// ==================== 动态相关接口 ====================

function getFeedList(params) {
  return get('/api/feed/list', params)
}

function getFeedDetail(feedId) {
  return get(`/api/feed/${feedId}`)
}

function publishFeed(data) {
  return post('/api/feed/publish', data)
}

function deleteFeed(feedId) {
  return del(`/api/feed/${feedId}`)
}

function likeFeed(feedId) {
  return post(`/api/feed/${feedId}/like`)
}

function unlikeFeed(feedId) {
  return del(`/api/feed/${feedId}/like`)
}

// ==================== 评论相关接口 ====================

function getComments(feedId, params) {
  return get(`/api/feed/${feedId}/comments`, params)
}

function addComment(feedId, data) {
  return post(`/api/feed/${feedId}/comments`, data)
}

function deleteComment(feedId, commentId) {
  return del(`/api/feed/${feedId}/comments/${commentId}`)
}

// ==================== 用户动态 ====================

function getMyFeeds(params) {
  return get('/api/user/feeds', params)
}

// ==================== 文件上传接口 ====================

function uploadImage(filePath) {
  return upload('/api/upload/image', filePath)
}

module.exports = {
  userLogin,
  getUserInfo,
  updateUserInfo,
  getUserStats,
  getFeedList,
  getFeedDetail,
  publishFeed,
  deleteFeed,
  likeFeed,
  unlikeFeed,
  getComments,
  addComment,
  deleteComment,
  getMyFeeds,
  uploadImage
}
