// utils/mock-data.js
// 模拟后端服务：维护会话内的用户发布动态、评论、点赞状态，模拟网络延迟。
// 该模块是有状态的"假服务器"，真实后端就绪后可整体替换，不影响上层 store。

const SPORT_TYPE_NAMES = ['跑步', '健身', '游泳', '篮球', '足球', '羽毛球', '瑜伽', '骑行', '登山', '其他']

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function createMockBackend() {
  let userPublishedFeeds = []
  let feedCommentsMap = {}
  let feedStateMap = {}

  function initFeedState(feedId, index) {
    if (!feedStateMap[feedId]) {
      feedStateMap[feedId] = {
        likeCount: (index * 7 + 3) % 100,
        commentCount: (index * 3 + 2) % 50,
        isLiked: index % 3 === 0
      }
    }
    return feedStateMap[feedId]
  }

  function buildBaseFeed(index) {
    const feedId = 'feed_' + index
    const feedSportType = (index % 10) + 1
    const state = initFeedState(feedId, index)
    return {
      id: feedId,
      content: `今天完成了${['5公里跑步', '1小时健身', '30分钟游泳', '一场篮球赛'][index % 4]}，感觉状态很好！坚持运动，健康生活 💪`,
      images: index % 3 === 0 ? [] : [
        'https://picsum.photos/400/300?random=' + index,
        'https://picsum.photos/400/300?random=' + (index + 100)
      ],
      sportType: feedSportType,
      sportTypeName: SPORT_TYPE_NAMES[feedSportType - 1],
      author: {
        userId: 'user_' + (index % 5 + 1),
        nickName: ['运动小王子', '健身达人', '跑步爱好者', '篮球高手', '瑜伽教练'][index % 5],
        avatarUrl: 'https://picsum.photos/100/100?random=' + (index % 5)
      },
      likeCount: state.likeCount,
      commentCount: state.commentCount,
      isLiked: state.isLiked,
      createTime: Date.now() - (index * 3600000)
    }
  }

  function getAllBaseFeeds() {
    const feeds = []
    for (let i = 1; i <= 100; i++) {
      feeds.push(buildBaseFeed(i))
    }
    return feeds
  }

  function findUserFeed(feedId) {
    return userPublishedFeeds.find(feed => feed.id === feedId)
  }

  function buildBaseComment(feedId, id) {
    return {
      id: 'comment_' + feedId + '_' + id,
      content: ['太棒了，向你学习！', '坚持就是胜利💪', '请问是在哪里跑的呀？', '我也想开始运动了', '加油！一起进步'][id % 5],
      author: {
        userId: 'user_' + (id % 8 + 1),
        nickName: ['小明', '运动达人', '健身小白', '跑步爱好者', '阳光少年', '元气满满', '追风少年', '健康生活'][id % 8],
        avatarUrl: 'https://picsum.photos/100/100?random=' + (id % 8 + 10)
      },
      createTime: Date.now() - (id * 3600000)
    }
  }

  function ensureCommentsLoaded(feedId) {
    if (feedCommentsMap[feedId]) return
    const state = feedStateMap[feedId]
    if (!state) {
      feedCommentsMap[feedId] = []
      return
    }
    const total = state.commentCount
    const comments = []
    for (let i = 1; i <= total; i++) {
      comments.push(buildBaseComment(feedId, i))
    }
    feedCommentsMap[feedId] = comments
  }

  return {
    async getFeedList(params = {}) {
      const { page = 1, pageSize = 10, sportType = 0 } = params
      await delay(500)

      const combinedFeeds = [...userPublishedFeeds, ...getAllBaseFeeds()]

      let filteredFeeds = combinedFeeds
      if (sportType && sportType > 0) {
        filteredFeeds = combinedFeeds.filter(feed => feed.sportType === sportType)
      }

      const startIndex = (page - 1) * pageSize
      const endIndex = startIndex + pageSize
      const pagedFeeds = filteredFeeds.slice(startIndex, endIndex)

      return {
        code: 0,
        data: {
          list: pagedFeeds,
          total: filteredFeeds.length,
          hasMore: endIndex < filteredFeeds.length
        }
      }
    },

    async getFeedDetail(feedId) {
      await delay(300)

      const userFeed = findUserFeed(feedId)
      if (userFeed) {
        return {
          code: 0,
          data: {
            ...userFeed,
            location: '当前位置'
          }
        }
      }

      const state = feedStateMap[feedId] || { likeCount: 88, commentCount: 25, isLiked: false }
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
          author: {
            userId: 'user_1',
            nickName: '运动小王子',
            avatarUrl: 'https://picsum.photos/100/100?random=1'
          },
          likeCount: state.likeCount,
          commentCount: state.commentCount,
          isLiked: state.isLiked,
          createTime: Date.now() - 2 * 60 * 60 * 1000,
          location: '杭州市西湖区'
        }
      }
    },

    async getComments(feedId, params = {}) {
      const { page = 1, pageSize = 20 } = params
      await delay(300)

      ensureCommentsLoaded(feedId)
      const allComments = feedCommentsMap[feedId] || []
      const startIndex = (page - 1) * pageSize
      const endIndex = startIndex + pageSize
      const pagedComments = allComments.slice(startIndex, endIndex)

      return {
        code: 0,
        data: {
          list: pagedComments,
          total: allComments.length,
          hasMore: endIndex < allComments.length
        }
      }
    },

    async publishFeed(data) {
      await delay(500)
      const newFeed = {
        id: 'feed_' + Date.now(),
        ...data,
        likeCount: 0,
        commentCount: 0,
        isLiked: false,
        createTime: Date.now()
      }
      userPublishedFeeds.unshift(newFeed)
      feedCommentsMap[newFeed.id] = []
      return {
        code: 0,
        data: newFeed,
        message: '发布成功'
      }
    },

    async toggleLike(feedId, isLiked) {
      await delay(200)
      const newIsLiked = !isLiked
      const delta = newIsLiked ? 1 : -1

      const userFeed = findUserFeed(feedId)
      if (userFeed) {
        userFeed.isLiked = newIsLiked
        userFeed.likeCount = Math.max(0, userFeed.likeCount + delta)
        return {
          code: 0,
          data: { isLiked: newIsLiked, likeCount: userFeed.likeCount }
        }
      }

      const state = feedStateMap[feedId]
      if (state) {
        state.isLiked = newIsLiked
        state.likeCount = Math.max(0, state.likeCount + delta)
        return {
          code: 0,
          data: { isLiked: newIsLiked, likeCount: state.likeCount }
        }
      }

      return {
        code: 0,
        data: { isLiked: newIsLiked, likeCount: newIsLiked ? 1 : 0 }
      }
    },

    async addComment(feedId, data) {
      await delay(300)
      ensureCommentsLoaded(feedId)

      const newComment = {
        id: 'comment_' + Date.now(),
        content: data.content,
        author: data.author,
        createTime: Date.now()
      }

      feedCommentsMap[feedId].unshift(newComment)

      const total = feedCommentsMap[feedId].length
      const userFeed = findUserFeed(feedId)
      if (userFeed) {
        userFeed.commentCount = total
      } else if (feedStateMap[feedId]) {
        feedStateMap[feedId].commentCount = total
      }

      return {
        code: 0,
        data: newComment
      }
    },

    async getMyFeeds() {
      await delay(300)
      return {
        code: 0,
        data: {
          list: userPublishedFeeds,
          total: userPublishedFeeds.length,
          hasMore: false
        }
      }
    },

    async getUserStats() {
      await delay(100)
      let totalLikes = 0
      userPublishedFeeds.forEach(feed => {
        totalLikes += feed.likeCount || 0
      })
      return {
        code: 0,
        data: {
          feedCount: userPublishedFeeds.length,
          likeCount: totalLikes,
          followCount: 0
        }
      }
    },

    reset() {
      userPublishedFeeds = []
      feedCommentsMap = {}
      feedStateMap = {}
    }
  }
}

module.exports = {
  createMockBackend,
  SPORT_TYPE_NAMES
}
