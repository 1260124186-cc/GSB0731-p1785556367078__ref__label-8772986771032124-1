// pages/profile/profile.js
const feedStore = require('../../utils/feed-store')
const { logout, checkLogin } = require('../../utils/auth')
const { relativeTime, showConfirm } = require('../../utils/util')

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

  _unsubscribe: null,

  onLoad() {
    this.checkLoginStatus()

    this._unsubscribe = feedStore.subscribe(() => {
      if (this.data.isLoggedIn) {
        this.syncFromStore()
      }
    })
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 })
    }
    this.checkLoginStatus()
    if (this.data.isLoggedIn) {
      this.syncFromStore()
      feedStore.loadMyFeeds().catch(() => {})
    }
  },

  onUnload() {
    if (this._unsubscribe) {
      this._unsubscribe()
      this._unsubscribe = null
    }
  },

  checkLoginStatus() {
    const isLoggedIn = checkLogin()
    const app = getApp()
    const userInfo = (app && app.globalData && app.globalData.userInfo) || null
    this.setData({
      isLoggedIn,
      userInfo: isLoggedIn ? userInfo : null
    })
    if (!isLoggedIn) {
      this.setData({
        myFeeds: [],
        stats: { feedCount: 0, likeCount: 0, followCount: 0 }
      })
    }
  },

  syncFromStore() {
    const app = getApp()
    const userInfo = (app && app.globalData && app.globalData.userInfo) || this.data.userInfo
    const myFeeds = feedStore.getMyFeedsSnapshot().slice(0, 3).map(item => ({
      ...item,
      createTimeText: relativeTime(item.createTime),
      author: item.author || userInfo
    }))
    const stats = feedStore.getUserStats()
    this.setData({
      myFeeds,
      stats: {
        feedCount: stats.feedCount,
        likeCount: stats.likeCount,
        followCount: 0
      },
      isLoading: false,
      userInfo
    })
  },

  goToLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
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
    wx.navigateTo({ url: '/pages/myfeeds/myfeeds' })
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
    if (!confirmed) return
    await logout()
    this.setData({
      isLoggedIn: false,
      userInfo: null,
      myFeeds: [],
      stats: { feedCount: 0, likeCount: 0, followCount: 0 }
    })
  },

  showAbout() {
    wx.showModal({
      title: '关于运动社区',
      content: '运动社区 v1.0.0\n\n记录运动，分享快乐！\n\n这是一个运动爱好者的交流平台，在这里你可以：\n• 分享运动心得\n• 结识运动伙伴\n• 发现运动乐趣\n\n坚持运动，健康生活！',
      showCancel: false
    })
  },

  onPullDownRefresh() {
    if (this.data.isLoggedIn) {
      feedStore.loadMyFeeds()
        .catch(() => {})
        .then(() => {
          this.syncFromStore()
          wx.stopPullDownRefresh()
        })
    } else {
      wx.stopPullDownRefresh()
    }
  }
})
