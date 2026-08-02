// utils/mockApi.js - 模拟后端服务
//
// 内置一份"服务器数据库"（基础动态、用户发布的动态、评论、点赞状态），
// 对外暴露与 utils/api.js 真实接口一致的异步方法（返回 Promise，响应结构为 { code, data }）。
// 所有模拟状态集中维护在 db 中，点赞、评论会真正更新数据库，
// 保证动态列表、详情页、我的动态读到的是同一份数据。

const BASE_TIME = Date.now()

const sportTypeNames = ['跑步', '健身', '游泳', '篮球', '足球', '羽毛球', '瑜伽', '骑行', '登山', '其他']

// ==================== 模拟数据库 ====================

const db = {
  baseFeeds: [],   // 预置的模拟动态
  baseFeedMap: {}, // feedId -> 基础动态记录
  userFeeds: [],   // 当前用户发布的动态（最新在前）
  comments: {},    // feedId -> 用户真实发表的评论（最新在前）
  likeStates: {}   // feedId -> { isLiked, likeCount } 点赞状态覆盖
}

// 生成一条基础动态记录（确定性生成，保证每次启动数据一致）
function makeBaseFeed(i) {
  const sportType = (i % 10) + 1
  return {
    id: 'feed_' + i,
    content: `今天完成了${['5公里跑步', '1小时健身', '30分钟游泳', '一场篮球赛'][i % 4]}，感觉状态很好！坚持运动，健康生活 💪`,
    images: i % 3 === 0 ? [] : [
      'https://picsum.photos/400/300?random=' + i,
      'https://picsum.photos/400/300?random=' + (i + 100)
    ],
    sportType,
    sportTypeName: sportTypeNames[sportType - 1],
    author: {
      userId: 'user_' + (i % 5 + 1),
      nickName: ['运动小王子', '健身达人', '跑步爱好者', '篮球高手', '瑜伽教练'][i % 5],
      avatarUrl: 'https://picsum.photos/100/100?random=' + (i % 5)
    },
    createTime: BASE_TIME - i * 3600000,
    baseLikeCount: (i * 7 + 3) % 100,
    baseCommentCount: (i * 3 + 2) % 50,
    baseIsLiked: i % 3 === 0
  }
}

for (let i = 1; i <= 100; i++) {
  const feed = makeBaseFeed(i)
  db.baseFeeds.push(feed)
  db.baseFeedMap[feed.id] = feed
}

// ==================== 内部工具 ====================

function findRecord(feedId) {
  return db.userFeeds.find(feed => feed.id === feedId) || db.baseFeedMap[feedId] || null
}

// 将数据库记录解析为对外统一的动态结构（合并点赞覆盖与新增评论数）
function resolveFeed(record) {
  const override = db.likeStates[record.id]
  const addedCount = (db.comments[record.id] || []).length
  return {
    id: record.id,
    content: record.content,
    images: record.images,
    sportType: record.sportType,
    sportTypeName: record.sportTypeName,
    author: record.author,
    createTime: record.createTime,
    isLiked: override ? override.isLiked : record.baseIsLiked,
    likeCount: override ? override.likeCount : record.baseLikeCount,
    commentCount: record.baseCommentCount + addedCount
  }
}

// 确定性生成第 n 条基础评论
function makeBaseComment(feedId, n) {
  return {
    id: 'comment_' + feedId + '_' + n,
    content: ['太棒了，向你学习！', '坚持就是胜利💪', '请问是在哪里跑的呀？', '我也想开始运动了', '加油！一起进步'][n % 5],
    author: {
      userId: 'user_' + (n % 8 + 1),
      nickName: ['小明', '运动达人', '健身小白', '跑步爱好者', '阳光少年', '元气满满', '追风少年', '健康生活'][n % 8],
      avatarUrl: 'https://picsum.photos/100/100?random=' + (n % 8 + 10)
    },
    createTime: BASE_TIME - n * 3600000
  }
}

// 模拟"服务器从 token 中识别当前用户"
function currentUser() {
  const app = getApp()
  return (app && app.globalData.userInfo) || {
    userId: 'user_current',
    nickName: '我',
    avatarUrl: '/images/default-avatar.png'
  }
}

// 模拟服务端校验令牌：退出登录 / 令牌过期后，写操作一律拒绝
function isTokenValid() {
  const app = getApp()
  return !!(app && app.globalData.token)
}

function unauthorized(reject) {
  reject({ code: 401, message: '登录已失效' })
}

function delay(data, ms) {
  return new Promise(resolve => setTimeout(() => resolve({ code: 0, data }), ms))
}

// ==================== 模拟接口（签名与真实接口一致） ====================

/**
 * 获取动态列表
 * @param {Object} params { page, pageSize, sportType }
 */
function getFeedList(params = {}) {
  const { page = 1, pageSize = 10, sportType = 0 } = params

  // 用户发布的动态排在最前
  let records = [...db.userFeeds, ...db.baseFeeds]
  if (sportType && sportType > 0) {
    records = records.filter(feed => feed.sportType === sportType)
  }

  const startIndex = (page - 1) * pageSize
  const list = records.slice(startIndex, startIndex + pageSize).map(resolveFeed)

  return delay({
    list,
    total: records.length,
    hasMore: startIndex + pageSize < records.length
  }, 500)
}

/**
 * 获取动态详情
 * 返回该动态自身的数据（与列表一致），互动数据为最新状态
 */
function getFeedDetail(feedId) {
  const record = findRecord(feedId)

  if (record) {
    const isUserFeed = db.userFeeds.indexOf(record) !== -1
    return delay({
      ...resolveFeed(record),
      location: isUserFeed ? '当前位置' : '杭州市西湖区'
    }, 300)
  }

  // 未知动态：返回固定的兜底详情
  return delay({
    id: feedId,
    content: '今天天气很好，完成了10公里的晨跑。沿着江边跑步，看着日出，感觉整个人都充满了能量！\n\n跑步不仅能锻炼身体，还能让心情变得愉悦。推荐大家都来尝试一下，一起享受运动的快乐！🏃‍♂️',
    images: [
      'https://picsum.photos/400/300?random=1',
      'https://picsum.photos/400/300?random=2',
      'https://picsum.photos/400/300?random=3'
    ],
    sportType: 1,
    sportTypeName: '跑步',
    author: {
      userId: 'user_1',
      nickName: '运动小王子',
      avatarUrl: 'https://picsum.photos/100/100?random=1'
    },
    likeCount: 88,
    commentCount: 25,
    isLiked: false,
    createTime: BASE_TIME - 2 * 3600000,
    location: '杭州市西湖区'
  }, 300)
}

/**
 * 获取评论列表
 * 用户真实发表的评论排在前，基础模拟评论按序补全，total 为两者之和
 */
function getComments(feedId, params = {}) {
  const { page = 1, pageSize = 20 } = params

  const added = db.comments[feedId] || []
  const record = findRecord(feedId)
  const baseCount = record ? record.baseCommentCount : 25
  const total = baseCount + added.length

  const startIndex = (page - 1) * pageSize
  const endIndex = Math.min(startIndex + pageSize, total)
  const list = []
  for (let i = startIndex; i < endIndex; i++) {
    list.push(i < added.length ? added[i] : makeBaseComment(feedId, i - added.length + 1))
  }

  return delay({
    list,
    total,
    hasMore: startIndex + pageSize < total
  }, 300)
}

/**
 * 发布动态
 */
function publishFeed(data) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (!isTokenValid()) {
        unauthorized(reject)
        return
      }
      const record = {
        id: 'feed_' + Date.now(),
        content: data.content,
        images: data.images || [],
        sportType: data.sportType,
        sportTypeName: data.sportTypeName,
        author: data.author,
        createTime: Date.now(),
        baseLikeCount: 0,
        baseCommentCount: 0,
        baseIsLiked: false
      }

      db.userFeeds.unshift(record)
      db.comments[record.id] = []

      resolve({
        code: 0,
        data: resolveFeed(record),
        message: '发布成功'
      })
    }, 500)
  })
}

/**
 * 点赞/取消点赞，返回权威的最新状态
 */
function toggleLike(feedId, currentIsLiked) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (!isTokenValid()) {
        unauthorized(reject)
        return
      }
      const record = findRecord(feedId)
      const current = record
        ? resolveFeed(record)
        : {
            isLiked: !!currentIsLiked,
            likeCount: (db.likeStates[feedId] || {}).likeCount || 0
          }

      const isLiked = !current.isLiked
      const likeCount = Math.max(0, current.likeCount + (isLiked ? 1 : -1))
      db.likeStates[feedId] = { isLiked, likeCount }

      resolve({
        code: 0,
        data: { isLiked, likeCount }
      })
    }, 200)
  })
}

/**
 * 发表评论，返回新评论与权威的最新评论总数
 */
function addComment(feedId, data) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (!isTokenValid()) {
        unauthorized(reject)
        return
      }
      const comment = {
        id: 'comment_' + Date.now(),
        content: data.content,
        author: currentUser(),
        createTime: Date.now()
      }

      if (!db.comments[feedId]) {
        db.comments[feedId] = []
      }
      db.comments[feedId].unshift(comment)

      const record = findRecord(feedId)
      const baseCount = record ? record.baseCommentCount : 25

      resolve({
        code: 0,
        data: {
          comment,
          commentCount: baseCount + db.comments[feedId].length
        }
      })
    }, 300)
  })
}

/**
 * 获取当前用户发布的动态列表
 */
function getUserFeeds() {
  return Promise.resolve({
    code: 0,
    data: { list: db.userFeeds.map(resolveFeed) }
  })
}

/**
 * 清空当前用户相关的数据（退出登录时调用）
 */
function resetUserData() {
  db.userFeeds = []
  db.comments = {}
  db.likeStates = {}
}

module.exports = {
  getFeedList,
  getFeedDetail,
  getComments,
  publishFeed,
  toggleLike,
  addComment,
  getUserFeeds,
  resetUserData
}
