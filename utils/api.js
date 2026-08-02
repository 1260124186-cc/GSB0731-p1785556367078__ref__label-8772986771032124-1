// utils/api.js - API 接口封装
// 真实接口用于对接后端；mock* 系列为无状态的模拟适配器，
// 所有可变状态（点赞数、评论数、用户发布的动态等）由 utils/feed-store.js 统一维护。

const { get, post, put, del, upload } = require('./request')

// ==================== 用户相关接口（真实后端） ====================

function userLogin(data) {
  return post('/api/user/login', data, { needAuth: false })
}

function getUserInfo(userId) {
  return get(`/api/user/${userId}`)
}

function updateUserInfo(data) {
  return put('/api/user/profile', data)
}

// ==================== 动态相关接口（真实后端） ====================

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

// ==================== 评论相关接口（真实后端） ====================

function getComments(feedId, params) {
  return get(`/api/feed/${feedId}/comments`, params)
}

function addComment(feedId, data) {
  return post(`/api/feed/${feedId}/comments`, data)
}

function deleteComment(feedId, commentId) {
  return del(`/api/feed/${feedId}/comments/${commentId}`)
}

// ==================== 文件上传（真实后端） ====================

function uploadImage(filePath) {
  return upload('/api/upload/image', filePath)
}

// ==================== 模拟数据适配器（无状态） ====================

const SPORT_TYPE_NAMES = ['跑步', '健身', '游泳', '篮球', '足球', '羽毛球', '瑜伽', '骑行', '登山', '其他']

const MOCK_AUTHOR_POOL = [
  { userId: 'user_1', nickName: '运动小王子', avatarUrl: 'https://picsum.photos/100/100?random=1' },
  { userId: 'user_2', nickName: '健身达人', avatarUrl: 'https://picsum.photos/100/100?random=2' },
  { userId: 'user_3', nickName: '跑步爱好者', avatarUrl: 'https://picsum.photos/100/100?random=3' },
  { userId: 'user_4', nickName: '篮球高手', avatarUrl: 'https://picsum.photos/100/100?random=4' },
  { userId: 'user_5', nickName: '瑜伽教练', avatarUrl: 'https://picsum.photos/100/100?random=5' }
]

const MOCK_CONTENT_POOL = ['5公里跑步', '1小时健身', '30分钟游泳', '一场篮球赛']

const MOCK_COMMENT_TEXTS = ['太棒了，向你学习！', '坚持就是胜利💪', '请问是在哪里跑的呀？', '我也想开始运动了', '加油！一起进步']
const MOCK_COMMENT_AUTHORS = [
  { userId: 'user_1', nickName: '小明', avatarUrl: 'https://picsum.photos/100/100?random=10' },
  { userId: 'user_2', nickName: '运动达人', avatarUrl: 'https://picsum.photos/100/100?random=11' },
  { userId: 'user_3', nickName: '健身小白', avatarUrl: 'https://picsum.photos/100/100?random=12' },
  { userId: 'user_4', nickName: '跑步爱好者', avatarUrl: 'https://picsum.photos/100/100?random=13' },
  { userId: 'user_5', nickName: '阳光少年', avatarUrl: 'https://picsum.photos/100/100?random=14' },
  { userId: 'user_6', nickName: '元气满满', avatarUrl: 'https://picsum.photos/100/100?random=15' },
  { userId: 'user_7', nickName: '追风少年', avatarUrl: 'https://picsum.photos/100/100?random=16' },
  { userId: 'user_8', nickName: '健康生活', avatarUrl: 'https://picsum.photos/100/100?random=17' }
]

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function buildMockBaseFeed(i) {
  const feedId = 'feed_' + i
  const sportType = (i % 10) + 1
  return {
    id: feedId,
    content: `今天完成了${MOCK_CONTENT_POOL[i % 4]}，感觉状态很好！坚持运动，健康生活 💪`,
    images: i % 3 === 0 ? [] : [
      'https://picsum.photos/400/300?random=' + i,
      'https://picsum.photos/400/300?random=' + (i + 100)
    ],
    sportType,
    sportTypeName: SPORT_TYPE_NAMES[sportType - 1],
    author: MOCK_AUTHOR_POOL[i % 5],
    likeCount: (i * 7 + 3) % 100,
    commentCount: (i * 3 + 2) % 50,
    isLiked: i % 3 === 0,
    createTime: Date.now() - i * 3600000
  }
}

/**
 * 模拟获取动态列表
 * @param {Object} params { page, pageSize, sportType }
 * @param {Array} extraFeeds 用户发布的动态（由 store 注入），排在列表最前面
 * @param {Object} [feedCache] 已缓存的动态状态（id -> feed），用于保留点赞/评论数等本地变更
 */
async function mockGetFeedList(params = {}, extraFeeds = [], feedCache = {}) {
  const { page = 1, pageSize = 10, sportType = 0 } = params

  const baseFeeds = []
  for (let i = 1; i <= 100; i++) {
    const base = buildMockBaseFeed(i)
    const cached = feedCache[base.id]
    if (cached) {
      baseFeeds.push({
        ...base,
        isLiked: cached.isLiked != null ? cached.isLiked : base.isLiked,
        likeCount: cached.likeCount != null ? cached.likeCount : base.likeCount,
        commentCount: cached.commentCount != null ? cached.commentCount : base.commentCount
      })
    } else {
      baseFeeds.push(base)
    }
  }

  const combined = [...extraFeeds, ...baseFeeds]
  const filtered = sportType && sportType > 0
    ? combined.filter(feed => feed.sportType === sportType)
    : combined

  const start = (page - 1) * pageSize
  const end = start + pageSize
  const list = filtered.slice(start, end)

  await delay(500)
  return {
    code: 0,
    data: {
      list,
      total: filtered.length,
      hasMore: end < filtered.length
    }
  }
}

/**
 * 模拟获取动态详情
 * 设计原则：沿用 feedMap 里这条动态的原始字段（author/sportType/images/createTime/content 等），
 * 只补齐详情接口才有的字段（location、可能的完整正文），避免把同一条动态改成另一条。
 *
 * @param {string} feedId
 * @param {Object} [cached] store 中已缓存的动态对象（含最新点赞/评论数、isMine 标记、列表原始字段）
 */
async function mockGetFeedDetail(feedId, cached) {
  await delay(300)

  // 有缓存（无论是我发布的还是列表带过来的）：以缓存为基底，只补缺失字段
  if (cached) {
    const detail = { ...cached }
    if (!detail.location) {
      detail.location = detail.isMine ? '当前位置' : '杭州市西湖区'
    }
    // 列表摘要 content 通常已完整；这里作为详情接口的语义补齐点，
    // 如果后端有"完整正文"字段可在此覆盖，mock 下保持原文不变。
    return {
      code: 0,
      data: detail
    }
  }

  // 无缓存（例如直接通过分享链接冷启动）：使用兜底详情数据
  return {
    code: 0,
    data: {
      id: feedId,
      content: '今天天气很好，完成了10公里的晨跑。沿着江边跑步，看着日出，感觉整个人都充满了能量！\n\n跑步不仅能锻炼身体，还能让心情变得愉悦。推荐大家都来尝试一下，一起享受运动的快乐！🏃‍♂️',
      images: [
        'https://picsum.photos/400/300?random=1',
        'https://picsum.photos/400/300?random=2',
        'https://picsum.photos/400/300?random=3'
      ],
      sportType: 1,
      sportTypeName: '跑步',
      author: MOCK_AUTHOR_POOL[0],
      likeCount: 88,
      commentCount: 25,
      isLiked: false,
      createTime: Date.now() - 2 * 60 * 60 * 1000,
      location: '杭州市西湖区'
    }
  }
}

/**
 * 模拟获取评论列表
 * @param {string} feedId
 * @param {Object} params { page, pageSize, total, realComments }
 *   total: 评论总数（含 pending）；realComments: 本地待服务端回流的评论占位，会置顶返回
 */
async function mockGetComments(feedId, params = {}) {
  const { page = 1, pageSize = 20, total = 0, realComments = [] } = params

  const baseTotal = Math.max(0, total - realComments.length)
  const all = [...realComments]
  for (let i = 0; i < baseTotal; i++) {
    const id = i + 1
    all.push({
      id: 'comment_' + feedId + '_' + id,
      content: MOCK_COMMENT_TEXTS[id % 5],
      author: MOCK_COMMENT_AUTHORS[id % 8],
      createTime: Date.now() - id * 3600000
    })
  }

  const start = (page - 1) * pageSize
  const end = start + pageSize
  const list = all.slice(start, end)

  await delay(300)
  return {
    code: 0,
    data: {
      list,
      total: all.length,
      hasMore: end < all.length
    }
  }
}

/**
 * 模拟发布动态
 */
async function mockPublishFeed(data) {
  await delay(500)
  return {
    code: 0,
    data: {
      id: 'feed_' + Date.now(),
      ...data,
      likeCount: 0,
      commentCount: 0,
      isLiked: false,
      createTime: Date.now()
    },
    message: '发布成功'
  }
}

/**
 * 模拟点赞/取消点赞
 */
async function mockToggleLike(feedId, isLiked) {
  await delay(200)
  return {
    code: 0,
    data: { isLiked: !isLiked }
  }
}

/**
 * 模拟发表评论
 */
async function mockAddComment(feedId, data, currentUser) {
  await delay(300)
  return {
    code: 0,
    data: {
      id: 'comment_' + Date.now(),
      content: data.content,
      author: currentUser || {
        userId: 'user_current',
        nickName: '我',
        avatarUrl: '/images/default-avatar.png'
      },
      createTime: Date.now()
    }
  }
}

module.exports = {
  // 真实接口
  userLogin,
  getUserInfo,
  updateUserInfo,
  getFeedList,
  getFeedDetail,
  publishFeed,
  deleteFeed,
  likeFeed,
  unlikeFeed,
  getComments,
  addComment,
  deleteComment,
  uploadImage,

  // 模拟适配器（由 feed-store 调用）
  mockGetFeedList,
  mockGetFeedDetail,
  mockGetComments,
  mockPublishFeed,
  mockToggleLike,
  mockAddComment
}
