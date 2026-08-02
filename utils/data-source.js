// utils/data-source.js
// 数据源适配器：通过 USE_MOCK 开关在模拟后端与真实接口之间切换。
// 上层 store 只依赖此模块暴露的统一接口，切换真实后端时只需将 USE_MOCK 置为 false。

const api = require('./api')
const { createMockBackend } = require('./mock-data')

const USE_MOCK = true

const mockBackend = createMockBackend()

const realDataSource = {
  getFeedList(params) {
    return api.getFeedList(params)
  },
  getFeedDetail(feedId) {
    return api.getFeedDetail(feedId)
  },
  getComments(feedId, params) {
    return api.getComments(feedId, params)
  },
  publishFeed(data) {
    return api.publishFeed(data)
  },
  async toggleLike(feedId, isLiked) {
    return isLiked ? api.unlikeFeed(feedId) : api.likeFeed(feedId)
  },
  addComment(feedId, data) {
    return api.addComment(feedId, data)
  },
  getMyFeeds(params) {
    return api.getMyFeeds(params)
  },
  getUserStats() {
    return api.getUserStats()
  },
  reset() {}
}

const backend = USE_MOCK ? mockBackend : realDataSource
backend.USE_MOCK = USE_MOCK

module.exports = backend
