// pages/myfeeds/myfeeds.js
const feedStore = require('../../utils/feed-store')
const { checkLogin } = require('../../utils/auth')

const app = getApp()

Page({
  data: {
    feedList: [],
    isLoading: false,
    isRefreshing: false,
    userInfo: null
  },

  onLoad() {
    const isLoggedIn = checkLogin()
    if (!isLoggedIn) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }

    this.setData({
      userInfo: app.globalData.userInfo
    })

    this._unsubscribe = feedStore.subscribe(this.handleStoreChange.bind(this))
    this.loadFeedList(true)
  },

  onShow() {
    if (feedStore.isMyFeedsStale() && !this.data.isLoading) {
      this.loadFeedList(true)
    }
  },

  onUnload() {
    if (this._unsubscribe) {
      this._unsubscribe()
      this._unsubscribe = null
    }
  },

  handleStoreChange(type, payload) {
    if (type === feedStore.EVENTS.FEED_UPDATED) {
      const index = this.data.feedList.findIndex(item => item.id === payload.id)
      if (index !== -1) {
        const fresh = feedStore.getFeed(payload.id)
        if (fresh) {
          this.setData({
            [`feedList[${index}]`]: Object.assign({}, fresh, {
              author: fresh.author || this.data.userInfo
            })
          })
        }
      }
    } else if (type === feedStore.EVENTS.MY_FEEDS_CHANGED) {
      this.loadFeedList(true)
    } else if (type === feedStore.EVENTS.RESET) {
      this.setData({ feedList: [] })
    }
  },

  async loadFeedList(refresh) {
    if (this.data.isLoading) return

    this.setData({ isLoading: true })

    try {
      await feedStore.loadMyFeeds({ refresh: refresh !== false })
      const userInfo = this.data.userInfo
      const feedList = feedStore.getMyFeedsView().map(item => Object.assign({}, item, {
        author: item.author || userInfo
      }))
      this.setData({ feedList: feedList })
    } catch (error) {
      console.error('加载我的动态失败:', error)
    } finally {
      this.setData({
        isLoading: false,
        isRefreshing: false
      })
    }
  },

  onPullDownRefresh() {
    if (this.data.isLoading) {
      wx.stopPullDownRefresh()
      return
    }
    this.setData({ isRefreshing: true })
    this.loadFeedList(true)
    wx.stopPullDownRefresh()
  },

  goToDetail(e) {
    const index = e.currentTarget.dataset.index
    const feed = this.data.feedList[index]
    if (!feed) return
    wx.navigateTo({
      url: `/pages/detail/detail?id=${feed.id}`
    })
  },

  previewImage(e) {
    const { urls, current } = e.currentTarget.dataset
    wx.previewImage({
      urls,
      current
    })
  }
})
