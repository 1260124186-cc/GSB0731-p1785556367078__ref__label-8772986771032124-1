// pages/myfeeds/myfeeds.js
const feedStore = require('../../utils/feedStore')
const session = require('../../utils/sessionStore')
const { relativeTime } = require('../../utils/util')

Page({
  data: {
    feedList: [],
    isLoading: false,
    isRefreshing: false,
    hasMore: false,
    userInfo: null
  },

  onLoad() {
    if (!session.isLoggedIn()) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }

    this.setData({
      userInfo: session.getCurrentUser()
    })

    // 订阅数据源，详情页点赞/评论、发布后都会就地/整表同步，无需 onShow 再重复拉取
    this.unsubscribe = feedStore.subscribe(this.onStoreChange.bind(this))
    this.loadFeedList()
  },

  onUnload() {
    if (this.unsubscribe) this.unsubscribe()
  },

  // 响应数据源变更
  onStoreChange(event) {
    if (event.type === 'update' && event.feed) {
      const index = this.data.feedList.findIndex(item => item.id === event.feed.id)
      if (index !== -1) {
        this.setData({
          [`feedList[${index}]`]: {
            ...this.data.feedList[index],
            isLiked: event.feed.isLiked,
            likeCount: event.feed.likeCount,
            commentCount: event.feed.commentCount
          }
        })
      }
    } else if (event.type === 'reset') {
      // reset 来自退出登录 / 401 失效：用户数据已清空，只清视图，
      // 绝不再重拉受保护的 mine 接口（此时已未登录）
      this.setData({ feedList: [] })
    } else if (event.type === 'publish') {
      // 仅在仍登录时才重拉，避免失效后误打接口
      if (session.isLoggedIn()) {
        this.loadFeedList()
      }
    }
  },

  // 加载动态列表 - 使用用户发布的动态
  async loadFeedList() {
    this.setData({ isLoading: true })

    try {
      const result = await feedStore.loadUserFeeds()
      const feedList = result.list.map(item => ({
        ...item,
        createTimeText: relativeTime(item.createTime),
        author: item.author || this.data.userInfo
      }))

      this.setData({
        feedList,
        isLoading: false,
        isRefreshing: false
      })
    } catch (error) {
      console.error('加载我的动态失败:', error)
      this.setData({ isLoading: false, isRefreshing: false })
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.setData({ isRefreshing: true })
    this.loadFeedList().then(() => wx.stopPullDownRefresh())
  },

  // 跳转到动态详情
  goToDetail(e) {
    const index = e.currentTarget.dataset.index
    const feed = this.data.feedList[index]
    wx.navigateTo({
      url: `/pages/detail/detail?id=${feed.id}`
    })
  },

  // 预览图片
  previewImage(e) {
    const { urls, current } = e.currentTarget.dataset
    wx.previewImage({
      urls,
      current
    })
  }
})
