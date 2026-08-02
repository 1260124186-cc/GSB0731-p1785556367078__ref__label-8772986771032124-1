// utils/mock/mockBackend.js - 模拟后端服务
//
// 这一层扮演“真实后端”的角色：在内存里维护动态、评论、点赞状态，
// 所有写操作都会真正改动内存数据并回传最新结果，保证前端拿到的是权威值。
// 接入真实后端时整个文件可以删除，只需把 feedService 的 USE_MOCK 关掉即可。

const DELAY = {
  list: 500,
  detail: 300,
  comments: 300,
  publish: 500,
  like: 200,
  comment: 300
}

const SPORT_TYPE_NAMES = ['跑步', '健身', '游泳', '篮球', '足球', '羽毛球', '瑜伽', '骑行', '登山', '其他']

// ==================== 内存数据 ====================

// 系统预置动态（懒加载生成一次）
let seedFeeds = null
// 用户发布的动态 id 列表（保持发布顺序，最新在前）
let userFeedIds = []
// 所有动态的权威状态，key: feedId
// { id, content, images, sportType, sportTypeName, author, likeCount, commentCount, isLiked, createTime, location? }
let feedTable = {}
// 每个动态的评论列表，key: feedId => comment[]
let commentTable = {}

/**
 * 生成系统预置动态（确定性数据，保证多次读取一致）
 */
function ensureSeedFeeds() {
  if (seedFeeds) return seedFeeds

  seedFeeds = []
  for (let i = 1; i <= 100; i++) {
    const feedId = 'feed_' + i
    const sportType = (i % 10) + 1
    const feed = {
      id: feedId,
      content: `今天完成了${['5公里跑步', '1小时健身', '30分钟游泳', '一场篮球赛'][i % 4]}，感觉状态很好！坚持运动，健康生活 💪`,
      images: i % 3 === 0 ? [] : [
        'https://picsum.photos/400/300?random=' + i,
        'https://picsum.photos/400/300?random=' + (i + 100)
      ],
      sportType,
      sportTypeName: SPORT_TYPE_NAMES[sportType - 1],
      author: {
        userId: 'user_' + (i % 5 + 1),
        nickName: ['运动小王子', '健身达人', '跑步爱好者', '篮球高手', '瑜伽教练'][i % 5],
        avatarUrl: 'https://picsum.photos/100/100?random=' + (i % 5)
      },
      likeCount: (i * 7 + 3) % 100,
      commentCount: (i * 3 + 2) % 50,
      isLiked: i % 3 === 0,
      createTime: Date.now() - (i * 3600000),
      location: i === 1 ? '杭州市西湖区' : ''
    }
    feedTable[feedId] = feed
    seedFeeds.push(feedId)
  }
  return seedFeeds
}

/**
 * 为系统动态懒生成评论（数量与 commentCount 对齐）
 */
function ensureSeedComments(feedId) {
  if (commentTable[feedId]) return commentTable[feedId]

  const feed = feedTable[feedId]
  const total = feed ? feed.commentCount : 0
  const comments = []
  for (let id = 1; id <= total; id++) {
    comments.push({
      id: 'comment_' + feedId + '_' + id,
      content: ['太棒了，向你学习！', '坚持就是胜利💪', '请问是在哪里跑的呀？', '我也想开始运动了', '加油！一起进步'][id % 5],
      author: {
        userId: 'user_' + (id % 8 + 1),
        nickName: ['小明', '运动达人', '健身小白', '跑步爱好者', '阳光少年', '元气满满', '追风少年', '健康生活'][id % 8],
        avatarUrl: 'https://picsum.photos/100/100?random=' + (id % 8 + 10)
      },
      createTime: Date.now() - (id * 3600000)
    })
  }
  commentTable[feedId] = comments
  return comments
}

/**
 * 组合出当前完整的动态顺序：用户发布的在前，系统预置在后
 */
function getOrderedFeedIds() {
  ensureSeedFeeds()
  return [...userFeedIds, ...seedFeeds]
}

function delay(fn, ms) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(fn()), ms)
  })
}

// ==================== 模拟接口 ====================

/**
 * 动态列表（支持运动类型筛选与分页）
 */
function getFeedList(params = {}) {
  const { page = 1, pageSize = 10, sportType = 0 } = params

  let ids = getOrderedFeedIds()
  if (sportType && sportType > 0) {
    ids = ids.filter(id => feedTable[id] && feedTable[id].sportType === sportType)
  }

  const startIndex = (page - 1) * pageSize
  const endIndex = startIndex + pageSize
  const pagedIds = ids.slice(startIndex, endIndex)
  const list = pagedIds.map(id => ({ ...feedTable[id] }))

  return delay(() => ({
    code: 0,
    data: {
      list,
      total: ids.length,
      hasMore: endIndex < ids.length
    }
  }), DELAY.list)
}

/**
 * 动态详情
 */
function getFeedDetail(feedId) {
  ensureSeedFeeds()
  const feed = feedTable[feedId]

  return delay(() => {
    if (!feed) {
      return { code: 404, message: '动态不存在' }
    }
    return {
      code: 0,
      data: { ...feed, location: feed.location || '当前位置' }
    }
  }, DELAY.detail)
}

/**
 * 评论列表（分页）
 */
function getComments(feedId, params = {}) {
  const { page = 1, pageSize = 20 } = params
  const comments = ensureSeedComments(feedId)

  const startIndex = (page - 1) * pageSize
  const endIndex = startIndex + pageSize
  const pagedComments = comments.slice(startIndex, endIndex).map(c => ({ ...c }))

  return delay(() => ({
    code: 0,
    data: {
      list: pagedComments,
      total: comments.length,
      hasMore: endIndex < comments.length
    }
  }), DELAY.comments)
}

/**
 * 发布动态
 */
function publishFeed(data) {
  const feedId = 'feed_' + Date.now()
  const newFeed = {
    id: feedId,
    ...data,
    likeCount: 0,
    commentCount: 0,
    isLiked: false,
    createTime: Date.now()
  }
  feedTable[feedId] = newFeed
  commentTable[feedId] = []
  userFeedIds.unshift(feedId)

  return delay(() => ({
    code: 0,
    data: { ...newFeed },
    message: '发布成功'
  }), DELAY.publish)
}

/**
 * 点赞 / 取消点赞（服务端权威计数）
 */
function toggleLike(feedId) {
  const feed = feedTable[feedId]

  return delay(() => {
    if (!feed) {
      return { code: 404, message: '动态不存在' }
    }
    feed.isLiked = !feed.isLiked
    feed.likeCount = Math.max(0, feed.likeCount + (feed.isLiked ? 1 : -1))
    return {
      code: 0,
      data: {
        isLiked: feed.isLiked,
        likeCount: feed.likeCount
      }
    }
  }, DELAY.like)
}

/**
 * 发表评论（服务端权威计数）
 */
function addComment(feedId, data) {
  const feed = feedTable[feedId]
  const comments = ensureSeedComments(feedId)
  const newComment = {
    id: 'comment_' + Date.now(),
    content: data.content,
    author: data.author || {
      userId: 'user_current',
      nickName: '我',
      avatarUrl: '/images/default-avatar.png'
    },
    createTime: Date.now()
  }
  comments.unshift(newComment)
  if (feed) {
    feed.commentCount = comments.length
  }

  return delay(() => ({
    code: 0,
    data: {
      comment: { ...newComment },
      commentCount: feed ? feed.commentCount : comments.length
    }
  }), DELAY.comment)
}

/**
 * 用户发布的动态列表（供“我的动态”“个人中心”使用）
 */
function getUserFeeds() {
  return delay(() => ({
    code: 0,
    data: {
      list: userFeedIds.map(id => ({ ...feedTable[id] }))
    }
  }), 0)
}

/**
 * 退出登录时清理用户产生的数据
 */
function clearUserData() {
  userFeedIds.forEach(id => {
    delete feedTable[id]
    delete commentTable[id]
  })
  userFeedIds = []
}

module.exports = {
  getFeedList,
  getFeedDetail,
  getComments,
  publishFeed,
  toggleLike,
  addComment,
  getUserFeeds,
  clearUserData
}
