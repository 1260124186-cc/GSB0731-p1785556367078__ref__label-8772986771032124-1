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

  onLoad() {
    this.checkLoginStatus()
    this._unsubscribe = feedStore.subscribe(this.handleStoreChange.bind(this))
    this.loadFeedList(true)
  },

  onUnload() {
    if (this._unsubscribe) {
      this._unsubscribe()
      this._unsubscribe = null
    }
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 0
      })
    }
    this.checkLoginStatus()

    if (feedStore.isFeedListStale() && !this.data.isLoading) {
      this.refreshList()
    }
  },

  handleStoreChange(type, payload) {
    if (type === feedStore.EVENTS.FEED_UPDATED) {
      const index = this.data.feedList.findIndex(item => item.id === payload.id)
      if (index !== -1) {
        const fresh = feedStore.getFeed(payload.id)
        if (fresh) {
          this.setData({
            [`feedList[${index}]`]: fresh
          })
        }
      }
    } else if (type === feedStore.EVENTS.RESET) {
      this.setData({
        feedList: [],
        page: 1,
        hasMore: true,
        isLoggedIn: false
      })
    }
  },

  checkLoginStatus() {
    this.setData({
      isLoggedIn: checkLogin()
    })
  },

  async loadFeedList(refresh) {
    if (this.data.isLoading) return
    if (!refresh && !this.data.hasMore) return

    this.setData({ isLoading: true })

    try {
      await feedStore.loadFeedList({
        refresh: refresh,
        sportType: this.data.currentSportType
      })

      const listState = feedStore.getFeedListState()
      this.setData({
        feedList: feedStore.getFeedListView(),
        page: listState.page,
        hasMore: listState.hasMore
      })
    } catch (error) {
      console.error('加载动态失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({
        isLoading: false,
        isRefreshing: false
      })
    }
  },

  onPullDownRefresh() {
    this.refreshList()
  },

  async refreshList() {
    if (this.data.isLoading) {
      wx.stopPullDownRefresh()
      return
    }
    this.setData({ isRefreshing: true })
    await this.loadFeedList(true)
    wx.stopPullDownRefresh()
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.isLoading) {
      this.loadFeedList(false)
    }
  },

  onSportTypeChange(e) {
    const sportType = parseInt(e.currentTarget.dataset.type)
    if (sportType === this.data.currentSportType) return
    if (this.data.isLoading) return

    this.setData({
      currentSportType: sportType,
      feedList: [],
      page: 1,
      hasMore: true
    })
    this.loadFeedList(true)
  },

  goToDetail(e) {
    const index = e.currentTarget.dataset.index
    const feed = this.data.feedList[index]
    if (!feed) return
    wx.navigateTo({
      url: `/pages/detail/detail?id=${feed.id}`
    })
  },

  async handleLike(e) {
    if (!this.data.isLoggedIn) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    const index = e.currentTarget.dataset.index
    const feed = this.data.feedList[index]
    if (!feed) return

    try {
      await feedStore.toggleLike(feed.id)
    } catch (error) {
      console.error('点赞失败:', error)
    }
  },

  previewImage(e) {
    const { urls, current } = e.currentTarget.dataset
    wx.previewImage({
      urls,
      current
    })
  },

  goToLogin() {
    wx.navigateTo({
      url: '/pages/login/login'
    })
  }
})
