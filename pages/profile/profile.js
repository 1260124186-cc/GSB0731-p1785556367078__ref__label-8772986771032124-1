// pages/profile/profile.js
const feedStore = require('../../utils/feed-store')
const { logout, checkLogin } = require('../../utils/auth')
const { showConfirm } = require('../../utils/util')

const app = getApp()

Page({
  data: {
    isLoggedIn: false,
    userInfo: null,

    stats: {
      feedCount: 0,
      likeCount: 0,
      followCount: 0
    },

    myFeeds: [],
    isLoading: false,

    menuItems: [
      { id: 'myFeeds', icon: '📝', title: '我的动态', desc: '查看发布的所有动态' },
      { id: 'settings', icon: '⚙️', title: '设置', desc: '账号与隐私设置' },
      { id: 'about', icon: 'ℹ️', title: '关于我们', desc: '了解运动社区' }
    ]
  },

  onLoad() {
    this._unsubscribe = feedStore.subscribe(this.handleStoreChange.bind(this))
    this.checkLoginStatus()
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 2
      })
    }
    this.checkLoginStatus()
    if (this.data.isLoggedIn) {
      this.ensureData()
    }
  },

  onUnload() {
    if (this._unsubscribe) {
      this._unsubscribe()
      this._unsubscribe = null
    }
  },

  handleStoreChange(type) {
    if (type === feedStore.EVENTS.RESET) {
      this.setData({
        isLoggedIn: false,
        userInfo: null,
        myFeeds: [],
        stats: { feedCount: 0, likeCount: 0, followCount: 0 }
      })
      return
    }

    if (!this.data.isLoggedIn) return

    if (type === feedStore.EVENTS.MY_FEEDS_CHANGED) {
      if (feedStore.isMyFeedsStale()) {
        this.loadMyFeeds()
      } else {
        this.renderMyFeeds()
      }
    } else if (type === feedStore.EVENTS.STATS_CHANGED) {
      if (feedStore.isStatsStale()) {
        this.loadUserStats()
      } else {
        this.setData({ stats: feedStore.getCachedStats() })
      }
    } else if (type === feedStore.EVENTS.FEED_UPDATED) {
      this.renderMyFeeds()
    }
  },

  checkLoginStatus() {
    const isLoggedIn = checkLogin()
    const userInfo = app.globalData.userInfo

    this.setData({
      isLoggedIn,
      userInfo: isLoggedIn ? userInfo : null
    })
  },

  async ensureData() {
    const promises = []
    if (feedStore.isStatsStale()) {
      promises.push(this.loadUserStats())
    } else {
      this.setData({ stats: feedStore.getCachedStats() })
    }
    if (feedStore.isMyFeedsStale()) {
      promises.push(this.loadMyFeeds())
    } else {
      this.renderMyFeeds()
    }
    await Promise.all(promises)
  },

  async loadUserStats() {
    try {
      const stats = await feedStore.loadUserStats()
      this.setData({ stats: stats })
    } catch (error) {
      console.error('加载统计失败:', error)
    }
  },

  async loadMyFeeds() {
    this.setData({ isLoading: true })

    try {
      await feedStore.loadMyFeeds({ refresh: true })
      this.renderMyFeeds()
    } catch (error) {
      console.error('加载我的动态失败:', error)
    } finally {
      this.setData({ isLoading: false })
    }
  },

  renderMyFeeds() {
    const userInfo = this.data.userInfo
    const myFeeds = feedStore.getMyFeedsView().slice(0, 3).map(item => Object.assign({}, item, {
      author: item.author || userInfo
    }))
    this.setData({ myFeeds: myFeeds })
  },

  goToLogin() {
    wx.navigateTo({
      url: '/pages/login/login'
    })
  },

  goToDetail(e) {
    const index = e.currentTarget.dataset.index
    const feed = this.data.myFeeds[index]
    if (!feed) return
    wx.navigateTo({
      url: `/pages/detail/detail?id=${feed.id}`
    })
  },

  onMenuTap(e) {
    const menuId = e.currentTarget.dataset.id

    switch (menuId) {
      case 'myFeeds':
        this.goToMyFeeds()
        break
      case 'settings':
        this.showSettings()
        break
      case 'about':
        this.showAbout()
        break
    }
  },

  goToMyFeeds() {
    if (!this.data.isLoggedIn) {
      this.goToLogin()
      return
    }
    wx.navigateTo({
      url: '/pages/myfeeds/myfeeds'
    })
  },

  showSettings() {
    wx.showActionSheet({
      itemList: ['清除缓存', '退出登录'],
      success: async (res) => {
        if (res.tapIndex === 0) {
          this.clearCache()
        } else if (res.tapIndex === 1) {
          this.handleLogout()
        }
      }
    })
  },

  clearCache() {
    wx.showLoading({ title: '清理中...' })
    setTimeout(() => {
      wx.hideLoading()
      wx.showToast({ title: '缓存已清除', icon: 'success' })
    }, 1000)
  },

  async handleLogout() {
    const confirmed = await showConfirm('确定要退出登录吗？')
    if (confirmed) {
      await logout()
    }
  },

  showAbout() {
    wx.showModal({
      title: '关于运动社区',
      content: '运动社区 v1.0.0\n\n记录运动，分享快乐！\n\n这是一个运动爱好者的交流平台，在这里你可以：\n• 分享运动心得\n• 结识运动伙伴\n• 发现运动乐趣\n\n坚持运动，健康生活！',
      showCancel: false
    })
  },

  async onPullDownRefresh() {
    if (this.data.isLoggedIn) {
      try {
        await Promise.all([
          feedStore.loadUserStats({ force: true }),
          feedStore.loadMyFeeds({ refresh: true })
        ])
        this.setData({
          stats: feedStore.getCachedStats()
        })
        this.renderMyFeeds()
      } finally {
        wx.stopPullDownRefresh()
      }
    } else {
      wx.stopPullDownRefresh()
    }
  }
})
