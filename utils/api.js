// utils/api.js - API接口封装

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

// ==================== 模拟数据（开发测试用） ====================

// 存储用户发布的动态
let userPublishedFeeds = []

// 存储每个动态的评论（key: feedId, value: comments array）
let feedCommentsMap = {}

/**
 * 获取用户发布的动态列表
 */
function getUserPublishedFeeds() {
  return userPublishedFeeds
}

/**
 * 添加用户发布的动态
 */
function addUserPublishedFeed(feed) {
  userPublishedFeeds.unshift(feed)
  // 初始化该动态的评论列表为空
  feedCommentsMap[feed.id] = []
}

/**
 * 更新用户发布的动态数据
 */
function updateUserPublishedFeed(feedId, updates) {
  const index = userPublishedFeeds.findIndex(feed => feed.id === feedId)
  if (index !== -1) {
    userPublishedFeeds[index] = {
      ...userPublishedFeeds[index],
      ...updates
    }
  }
}

/**
 * 获取动态的评论列表
 */
function getFeedComments(feedId) {
  return feedCommentsMap[feedId] || null
}

/**
 * 添加评论到动态
 */
function addCommentToFeed(feedId, comment) {
  if (!feedCommentsMap[feedId]) {
    feedCommentsMap[feedId] = []
  }
  feedCommentsMap[feedId].unshift(comment)
}

// 缓存模拟数据动态的状态（点赞、评论数等）
let mockFeedsCache = {}

/**
 * 获取或初始化模拟动态的缓存数据
 */
function getMockFeedData(feedId, index) {
  if (!mockFeedsCache[feedId]) {
    // 初始化时使用基于索引的确定值
    mockFeedsCache[feedId] = {
      likeCount: (index * 7 + 3) % 100,
      commentCount: (index * 3 + 2) % 50,
      isLiked: index % 3 === 0
    }
  }
  return mockFeedsCache[feedId]
}

/**
 * 更新模拟动态的数据
 */
function updateMockFeedData(feedId, updates) {
  if (mockFeedsCache[feedId]) {
    mockFeedsCache[feedId] = {
      ...mockFeedsCache[feedId],
      ...updates
    }
  }
}

/**
 * 模拟获取动态列表
 */
function mockGetFeedList(params = {}) {
  return new Promise((resolve) => {
    const { page = 1, pageSize = 10, sportType = 0 } = params

    // 运动类型名称映射
    const sportTypeNames = ['跑步', '健身', '游泳', '篮球', '足球', '羽毛球', '瑜伽', '骑行', '登山', '其他']

    // 模拟数据
    const allFeeds = []

    // 生成更多数据用于筛选（使用确定性的值）
    for (let i = 1; i <= 100; i++) {
      const feedId = 'feed_' + i
      const feedSportType = (i % 10) + 1
      const cachedData = getMockFeedData(feedId, i)
      
      allFeeds.push({
        id: feedId,
        content: `今天完成了${['5公里跑步', '1小时健身', '30分钟游泳', '一场篮球赛'][i % 4]}，感觉状态很好！坚持运动，健康生活 💪`,
        images: i % 3 === 0 ? [] : [
          'https://picsum.photos/400/300?random=' + i,
          'https://picsum.photos/400/300?random=' + (i + 100)
        ],
        sportType: feedSportType,
        sportTypeName: sportTypeNames[feedSportType - 1],
        author: {
          userId: 'user_' + (i % 5 + 1),
          nickName: ['运动小王子', '健身达人', '跑步爱好者', '篮球高手', '瑜伽教练'][i % 5],
          avatarUrl: 'https://picsum.photos/100/100?random=' + (i % 5)
        },
        likeCount: cachedData.likeCount,
        commentCount: cachedData.commentCount,
        isLiked: cachedData.isLiked,
        // 使用基于索引的固定时间
        createTime: Date.now() - (i * 3600000)
      })
    }

    // 将用户发布的动态添加到列表前面
    const combinedFeeds = [...userPublishedFeeds, ...allFeeds]

    // 根据运动类型筛选
    let filteredFeeds = combinedFeeds
    if (sportType && sportType > 0) {
      filteredFeeds = combinedFeeds.filter(feed => feed.sportType === sportType)
    }

    // 分页
    const startIndex = (page - 1) * pageSize
    const endIndex = startIndex + pageSize
    const pagedFeeds = filteredFeeds.slice(startIndex, endIndex)

    setTimeout(() => {
      resolve({
        code: 0,
        data: {
          list: pagedFeeds,
          total: filteredFeeds.length,
          hasMore: endIndex < filteredFeeds.length
        }
      })
    }, 500)
  })
}

/**
 * 模拟获取动态详情
 */
function mockGetFeedDetail(feedId) {
  return new Promise((resolve) => {
    setTimeout(() => {
      // 先检查是否是用户发布的动态
      const userFeed = userPublishedFeeds.find(feed => feed.id === feedId)
      
      if (userFeed) {
        // 返回用户发布的动态数据
        resolve({
          code: 0,
          data: {
            ...userFeed,
            location: '当前位置'
          }
        })
      } else {
        // 获取缓存的数据状态
        const cachedData = mockFeedsCache[feedId] || { likeCount: 88, commentCount: 25, isLiked: false }
        
        // 返回模拟数据（使用缓存的状态）
        resolve({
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
            author: {
              userId: 'user_1',
              nickName: '运动小王子',
              avatarUrl: 'https://picsum.photos/100/100?random=1'
            },
            likeCount: cachedData.likeCount,
            commentCount: cachedData.commentCount,
            isLiked: cachedData.isLiked,
            createTime: Date.now() - 2 * 60 * 60 * 1000,
            location: '杭州市西湖区'
          }
        })
      }
    }, 300)
  })
}

/**
 * 模拟获取评论列表
 */
function mockGetComments(feedId, params = {}) {
  return new Promise((resolve) => {
    const { page = 1, pageSize = 20 } = params

    // 检查是否是用户发布的动态
    const userFeedComments = getFeedComments(feedId)
    
    if (userFeedComments !== null) {
      // 用户发布的动态，返回真实评论
      const startIndex = (page - 1) * pageSize
      const endIndex = startIndex + pageSize
      const pagedComments = userFeedComments.slice(startIndex, endIndex)
      
      setTimeout(() => {
        resolve({
          code: 0,
          data: {
            list: pagedComments,
            total: userFeedComments.length,
            hasMore: endIndex < userFeedComments.length
          }
        })
      }, 300)
    } else {
      // 模拟数据动态 - 根据缓存的 commentCount 生成对应数量的评论
      const cachedData = mockFeedsCache[feedId] || { commentCount: 25 }
      const totalComments = cachedData.commentCount
      
      const mockComments = []
      const startIndex = (page - 1) * pageSize
      const remaining = Math.max(0, totalComments - startIndex)

      for (let i = 0; i < Math.min(pageSize, remaining); i++) {
        const id = startIndex + i + 1
        mockComments.push({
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

      setTimeout(() => {
        resolve({
          code: 0,
          data: {
            list: mockComments,
            total: totalComments,
            hasMore: startIndex + pageSize < totalComments
          }
        })
      }, 300)
    }
  })
}

/**
 * 模拟发布动态
 */
function mockPublishFeed(data) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const newFeed = {
        id: 'feed_' + Date.now(),
        ...data,
        likeCount: 0,
        commentCount: 0,
        isLiked: false,
        createTime: Date.now()
      }

      // 添加到用户发布列表
      addUserPublishedFeed(newFeed)

      resolve({
        code: 0,
        data: newFeed,
        message: '发布成功'
      })
    }, 500)
  })
}

/**
 * 模拟点赞/取消点赞
 */
function mockToggleLike(feedId, isLiked) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        code: 0,
        data: {
          isLiked: !isLiked
        }
      })
    }, 200)
  })
}

/**
 * 模拟发表评论
 */
function mockAddComment(feedId, data) {
  const app = getApp()
  return new Promise((resolve) => {
    setTimeout(() => {
      const newComment = {
        id: 'comment_' + Date.now(),
        content: data.content,
        author: app.globalData.userInfo || {
          userId: 'user_current',
          nickName: '我',
          avatarUrl: '/images/default-avatar.png'
        },
        createTime: Date.now()
      }
      
      // 如果是用户发布的动态，添加评论到评论列表并更新 commentCount
      addCommentToFeed(feedId, newComment)
      
      // 更新用户发布动态的评论数
      const userFeed = userPublishedFeeds.find(feed => feed.id === feedId)
      if (userFeed) {
        const comments = getFeedComments(feedId) || []
        updateUserPublishedFeed(feedId, {
          commentCount: comments.length
        })
      } else {
        // 模拟数据动态，更新缓存的评论数
        if (mockFeedsCache[feedId]) {
          mockFeedsCache[feedId].commentCount = (mockFeedsCache[feedId].commentCount || 0) + 1
        }
      }
      
      resolve({
        code: 0,
        data: newComment
      })
    }, 300)
  })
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

  // 模拟接口（开发测试用）
  mockGetFeedList,
  mockGetFeedDetail,
  mockGetComments,
  mockPublishFeed,
  mockToggleLike,
  mockAddComment,
  getUserPublishedFeeds,
  updateUserPublishedFeed,
  updateMockFeedData
}
