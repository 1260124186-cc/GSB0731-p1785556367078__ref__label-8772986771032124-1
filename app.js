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
      require('./utils/feed-store').setCurrentUser(userInfo)
    }
  },

  setLoginInfo(token, userInfo) {
    this.globalData.token = token
    this.globalData.userInfo = userInfo
    wx.setStorageSync('token', token)
    wx.setStorageSync('userInfo', userInfo)
    require('./utils/feed-store').setCurrentUser(userInfo)
  },

  clearLoginInfo() {
    this.globalData.token = null
    this.globalData.userInfo = null
    wx.removeStorageSync('token')
    wx.removeStorageSync('userInfo')
    try {
      require('./utils/feed-store').reset()
    } catch (e) {
      console.warn('reset feedStore failed:', e)
    }
  },

  isLoggedIn() {
    return !!this.globalData.token
  }
})
