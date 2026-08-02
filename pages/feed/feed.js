// pages/feed/feed.js
const feedStore = require('../../utils/feed-store')
const { sportTypes } = require('../../utils/util')
const { checkLogin } = require('../../utils/auth')

Page({
  data: {
    feedList: [],
    page: 1,
    pageSize: 10,
    hasMore: true,
    isLoading: false,
    isRefreshing: false,
    sportTypes: sportTypes,
    currentSportType: 0,
    isLoggedIn: false
  },

  _unsubscribe: null,

  onLoad() {
    this.setData({ isLoggedIn: checkLogin() })

    this._unsubscribe = feedStore.onListChanged(() => {
      this.syncFromStore()
    })

    const snapshot = feedStore.getFeedListSnapshot(0)
    if (snapshot.inited) {
      this.syncFromStore()
    } else {
      this.loadFeedList(true)
    }
  },

  onUnload() {
    if (this._unsubscribe) {
      this._unsubscribe()
      this._unsubscribe = null
    }
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 })
    }
    this.setData({ isLoggedIn: checkLogin() })
    // 发布、详情页的修改已经由 store 广播；如果列表被标记为失效（例如刚发布完），
    // onShow 时主动拉取一次，保证用户看到最新内容。
    const snapshot = feedStore.getFeedListSnapshot()
    if (!snapshot.inited && !snapshot.isLoading) {
      this.loadFeedList(true)
    } else {
      this.syncFromStore()
    }
  },

  syncFromStore() {
    const snapshot = feedStore.getFeedListSnapshot()
    this.setData({
      feedList: snapshot.list,
      page: snapshot.page,
      hasMore: snapshot.hasMore,
      isLoading: snapshot.isLoading,
      currentSportType: snapshot.sportType,
      isRefreshing: false
    })
  },

  // 加载动态列表
  async loadFeedList(reset = false) {
    try {
      if (reset) {
        this.setData({ isRefreshing: true })
      }
      await feedStore.loadFeedList({ reset })
    } catch (error) {
      console.error('加载动态失败:', error)
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      this.setData({ isRefreshing: false })
    }
  },

  onPullDownRefresh() {
    this.loadFeedList(true).then(() => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    if (!this.data.isLoading && this.data.hasMore) {
      this.loadFeedList(false)
    }
  },

  // 切换运动类型筛选
  onSportTypeChange(e) {
    const sportType = parseInt(e.currentTarget.dataset.type, 10)
    if (sportType === this.data.currentSportType) return
    this.setData({ isRefreshing: true })
    feedStore.changeSportType(sportType).catch(() => {
      wx.showToast({ title: '加载失败', icon: 'none' })
    }).then(() => {
      this.setData({ isRefreshing: false })
    })
  },

  // 跳转到动态详情
  goToDetail(e) {
    const index = e.currentTarget.dataset.index
    const feed = this.data.feedList[index]
    if (!feed) return
    wx.navigateTo({
      url: `/pages/detail/detail?id=${feed.id}`
    })
  },

  // 点赞/取消点赞
  async handleLike(e) {
    if (!this.data.isLoggedIn) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      return
    }
    const index = e.currentTarget.dataset.index
    const feed = this.data.feedList[index]
    if (!feed) return
    try {
      await feedStore.toggleLike(feed.id)
    } catch (error) {
      console.error('点赞失败:', error)
      wx.showToast({ title: '操作失败', icon: 'none' })
    }
  },

  // 预览图片
  previewImage(e) {
    const { urls, current } = e.currentTarget.dataset
    wx.previewImage({ urls, current })
  },

  goToLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  }
})
