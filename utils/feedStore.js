// utils/feedStore.js - 动态单一数据源（Store）
//
// 目标：让「同一条动态」在全 App 只有一份权威状态，杜绝各页面各存一份、
// 再靠 Storage 标记互相打补丁的旧模式。
//
// 设计：
//   1. entities —— 按 id 规范化保存所有动态实体，是唯一数据源。
//   2. actions  —— 列表/详情/评论/发布/点赞/评论，全部经由 feedService，
//                  并把结果合并进 entities，写操作返回服务端权威值。
//   3. 订阅机制 —— 写操作后通过 emit 通知订阅者（各页面），
//                  页面据此就地刷新自己的视图，替代 Storage 同步标记。

const feedService = require('./feedService')

// 唯一数据源：feedId -> feed 实体
const entities = {}

// 订阅者列表
const listeners = []

/**
 * 订阅数据变更
 * @param {Function} fn 监听函数，接收 event: { type, feedId?, feed? }
 * @returns {Function} 取消订阅
 */
function subscribe(fn) {
  listeners.push(fn)
  return function unsubscribe() {
    const i = listeners.indexOf(fn)
    if (i !== -1) listeners.splice(i, 1)
  }
}

function emit(event) {
  // 复制一份，避免监听器在回调中取消订阅导致遍历错乱
  listeners.slice().forEach(fn => {
    try {
      fn(event)
    } catch (e) {
      console.error('feedStore listener error:', e)
    }
  })
}

/**
 * 合并单个实体到数据源（服务端为权威值，直接覆盖字段）
 */
function upsert(feed) {
  if (!feed || !feed.id) return feed
  entities[feed.id] = { ...entities[feed.id], ...feed }
  return entities[feed.id]
}

function upsertMany(list = []) {
  return list.map(upsert)
}

/**
 * 读取实体（页面同步渲染时可用，返回副本）
 */
function getFeed(feedId) {
  return entities[feedId] ? { ...entities[feedId] } : null
}

// ==================== Actions ====================

/**
 * 加载动态列表（分页 + 运动类型筛选）
 * @returns {Promise<{list, total, hasMore}>} list 为实体副本数组
 */
async function loadFeedList(params) {
  const data = await feedService.fetchFeedList(params)
  upsertMany(data.list)
  return {
    list: data.list.map(item => ({ ...entities[item.id] })),
    total: data.total,
    hasMore: data.hasMore
  }
}

/**
 * 加载当前用户发布的动态
 * @returns {Promise<{list}>}
 */
async function loadUserFeeds() {
  const data = await feedService.fetchUserFeeds()
  upsertMany(data.list)
  return {
    list: data.list.map(item => ({ ...entities[item.id] }))
  }
}

/**
 * 加载动态详情
 * @returns {Promise<Object>} 实体副本
 */
async function loadFeedDetail(feedId) {
  const feed = await feedService.fetchFeedDetail(feedId)
  const merged = upsert(feed)
  // 详情拿到的是服务端权威值，广播回列表/我的动态就地同步（切真实后端后尤为关键）
  emit({ type: 'update', feedId, feed: { ...merged } })
  return { ...merged }
}

/**
 * 加载评论列表（分页）
 * @returns {Promise<{list, total, hasMore}>}
 */
async function loadComments(feedId, params) {
  const data = await feedService.fetchComments(feedId, params)
  // 评论总数以列表 total 为权威值，回写实体并广播，保证列表页评论数与详情一致
  if (entities[feedId] && typeof data.total === 'number' && entities[feedId].commentCount !== data.total) {
    entities[feedId].commentCount = data.total
    emit({ type: 'update', feedId, feed: { ...entities[feedId] } })
  }
  return data
}

/**
 * 发布动态
 * @returns {Promise<Object>} 新动态实体
 */
async function publishFeed(data) {
  const feed = await feedService.publishFeed(data)
  upsert(feed)
  emit({ type: 'publish', feedId: feed.id, feed: { ...feed } })
  return { ...feed }
}

/**
 * 点赞 / 取消点赞（写入服务端权威值并广播）
 * @returns {Promise<Object>} 更新后的实体副本
 */
async function toggleLike(feedId) {
  const current = entities[feedId]
  const result = await feedService.toggleLike(feedId, current ? current.isLiked : false)
  const feed = upsert({ id: feedId, isLiked: result.isLiked, likeCount: result.likeCount })
  emit({ type: 'update', feedId, feed: { ...feed } })
  return { ...feed }
}

/**
 * 发表评论（写入服务端权威评论数并广播）
 * @returns {Promise<{comment, commentCount}>}
 */
async function addComment(feedId, data) {
  const result = await feedService.addComment(feedId, data)
  const feed = upsert({ id: feedId, commentCount: result.commentCount })
  emit({ type: 'update', feedId, feed: { ...feed } })
  return result
}

/**
 * 退出登录：清理用户产生的数据
 */
function clearUserData() {
  feedService.clearUserData()
  // 清空本地实体缓存，避免残留上一个用户的数据
  Object.keys(entities).forEach(id => delete entities[id])
  emit({ type: 'reset' })
}

module.exports = {
  subscribe,
  getFeed,
  loadFeedList,
  loadUserFeeds,
  loadFeedDetail,
  loadComments,
  publishFeed,
  toggleLike,
  addComment,
  clearUserData
}
