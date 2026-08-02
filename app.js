// app.js
App({
  globalData: {
    userInfo: null,
    token: null,
    baseUrl: 'https://api.example.com'
  },

  onLaunch() {
    this.checkLoginStatus()
  },

  checkLoginStatus() {
    const token = wx.getStorageSync('token')
    const userInfo = wx.getStorageSync('userInfo')

    if (token && userInfo) {
      this.globalData.token = token
      this.globalData.userInfo = userInfo
    }
  },

  setLoginInfo(token, userInfo) {
    this.globalData.token = token
    this.globalData.userInfo = userInfo
    wx.setStorageSync('token', token)
    wx.setStorageSync('userInfo', userInfo)
  },

  clearLoginInfo() {
    this.globalData.token = null
    this.globalData.userInfo = null
    wx.removeStorageSync('token')
    wx.removeStorageSync('userInfo')
    // 退出登录时清空动态模块的所有内存状态，防止数据串号
    try {
      require('./utils/feed-store').reset()
    } catch (e) {}
  },

  isLoggedIn() {
    return !!this.globalData.token
  }
})
