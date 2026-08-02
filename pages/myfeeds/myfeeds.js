// pages/myfeeds/myfeeds.js
const feedStore = require('../../utils/feed-store')
const { checkLogin } = require('../../utils/auth')

Page({
  data: {
    feedList: [],
    isLoading: false,
    isRefreshing: false,
    userInfo: null
  },

  _unsubscribe: null,

  onLoad() {
    if (!checkLogin()) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }

    const app = getApp()
    this.setData({ userInfo: app.globalData.userInfo })

    this._unsubscribe = feedStore.onMyFeedsChanged(() => {
      this.syncFromStore()
    })

    this.syncFromStore()
    feedStore.loadMyFeeds().catch((err) => {
      console.error('加载我的动态失败:', err)
    })
  },

  onShow() {
    this.syncFromStore()
  },

  onUnload() {
    if (this._unsubscribe) {
      this._unsubscribe()
      this._unsubscribe = null
    }
  },

  syncFromStore() {
    const app = getApp()
    const userInfo = (app && app.globalData && app.globalData.userInfo) || this.data.userInfo
    const feedList = feedStore.getMyFeedsSnapshot().map(item => ({
      ...item,
      author: item.author || userInfo
    }))
    this.setData({
      feedList,
      isLoading: false,
      isRefreshing: false,
      userInfo
    })
  },

  onPullDownRefresh() {
    feedStore.loadMyFeeds()
      .catch(() => {})
      .then(() => wx.stopPullDownRefresh())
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
    wx.previewImage({ urls, current })
  }
})
