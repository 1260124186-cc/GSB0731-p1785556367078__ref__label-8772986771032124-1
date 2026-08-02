// pages/profile/profile.js
const feedStore = require('../../utils/feedStore')
const { logout, checkLogin } = require('../../utils/auth')
const { relativeTime, showConfirm } = require('../../utils/util')

const app = getApp()

Page({
  data: {
    isLoggedIn: false,
    userInfo: null,
    
    // 用户统计
    stats: {
      feedCount: 0,
      likeCount: 0,
      followCount: 0
    },
    
    // 我的动态
    myFeeds: [],
    isLoading: false,
    
    // 功能菜单
    menuItems: [
      { id: 'myFeeds', icon: '📝', title: '我的动态', desc: '查看发布的所有动态' },
      { id: 'settings', icon: '⚙️', title: '设置', desc: '账号与隐私设置' },
      { id: 'about', icon: 'ℹ️', title: '关于我们', desc: '了解运动社区' }
    ]
  },

  onLoad() {
    this.checkLoginStatus()
  },

  onShow() {
    // 设置自定义 tabBar 选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 2
      })
    }
    this.checkLoginStatus()
    if (this.data.isLoggedIn) {
      this.loadMyFeeds()
      this.loadUserStats()
    }
  },

  // 检查登录状态
  checkLoginStatus() {
    const isLoggedIn = checkLogin()
    const userInfo = app.globalData.userInfo
    
    this.setData({
      isLoggedIn,
      userInfo: isLoggedIn ? userInfo : null
    })
  },

  // 加载用户统计
  async loadUserStats() {
    try {
      const stats = await feedStore.fetchUserStats()
      if (!stats) return // 会话已失效，结果作废
      this.setData({ stats })
    } catch (error) {
      console.error('加载用户统计失败:', error)
    }
  },

  // 加载我的动态 - 从数据层获取用户发布的动态
  async loadMyFeeds() {
    this.setData({ isLoading: true })

    try {
      const list = await feedStore.fetchUserFeeds()
      if (!list) {
        // 会话已失效，结果作废
        this.setData({ isLoading: false })
        return
      }

      // 只显示最近3条
      const myFeeds = list.slice(0, 3).map(item => ({
        ...item,
        createTimeText: relativeTime(item.createTime),
        author: item.author || this.data.userInfo
      }))

      this.setData({
        myFeeds,
        isLoading: false
      })
    } catch (error) {
      console.error('加载我的动态失败:', error)
      this.setData({ isLoading: false })
    }
  },

  // 跳转到登录页
  goToLogin() {
    wx.navigateTo({
      url: '/pages/login/login'
    })
  },

  // 跳转到动态详情
  goToDetail(e) {
    const index = e.currentTarget.dataset.index
    const feed = this.data.myFeeds[index]
    wx.navigateTo({
      url: `/pages/detail/detail?id=${feed.id}&fromMyFeeds=true`
    })
  },

  // 菜单点击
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

  // 跳转到我的动态列表
  goToMyFeeds() {
    if (!this.data.isLoggedIn) {
      this.goToLogin()
      return
    }
    wx.navigateTo({
      url: '/pages/myfeeds/myfeeds'
    })
  },

  // 显示设置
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

  // 清除缓存
  clearCache() {
    wx.showLoading({ title: '清理中...' })
    setTimeout(() => {
      wx.hideLoading()
      wx.showToast({ title: '缓存已清除', icon: 'success' })
    }, 1000)
  },

  // 退出登录
  async handleLogout() {
    const confirmed = await showConfirm('确定要退出登录吗？')
    if (confirmed) {
      await logout()
      this.setData({
        isLoggedIn: false,
        userInfo: null,
        myFeeds: [],
        stats: { feedCount: 0, likeCount: 0, followCount: 0 }
      })
    }
  },

  // 关于我们
  showAbout() {
    wx.showModal({
      title: '关于运动社区',
      content: '运动社区 v1.0.0\n\n记录运动，分享快乐！\n\n这是一个运动爱好者的交流平台，在这里你可以：\n• 分享运动心得\n• 结识运动伙伴\n• 发现运动乐趣\n\n坚持运动，健康生活！',
      showCancel: false
    })
  },

  // 下拉刷新
  onPullDownRefresh() {
    if (this.data.isLoggedIn) {
      this.loadUserStats()
      this.loadMyFeeds()
    }
    wx.stopPullDownRefresh()
  }
})
