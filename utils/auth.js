// utils/auth.js - 用户认证模块

const { post } = require('./request')
const feedStore = require('./feed-store')
const dataSource = require('./data-source')

const app = getApp()

function wxLogin() {
  return new Promise((resolve, reject) => {
    wx.login({
      success: (res) => {
        if (res.code) {
          resolve(res.code)
        } else {
          reject(new Error('登录失败'))
        }
      },
      fail: (err) => {
        reject(err)
      }
    })
  })
}

function getUserProfile() {
  return new Promise((resolve, reject) => {
    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: (res) => {
        resolve(res.userInfo)
      },
      fail: (err) => {
        reject(err)
      }
    })
  })
}

function getUserProfileWithFallback() {
  return getUserProfile().catch(() => ({
    nickName: '运动达人',
    avatarUrl: '/images/default-avatar.png'
  }))
}

async function realLogin() {
  const code = await wxLogin()
  const userInfo = await getUserProfileWithFallback()

  const result = await post('/api/user/login', {
    code: code,
    userInfo: userInfo
  }, {
    needAuth: false,
    loadingText: '登录中...'
  })

  if (result.data) {
    const finalUserInfo = result.data.userInfo || userInfo
    app.setLoginInfo(result.data.token, finalUserInfo)
    feedStore.setCurrentUser(finalUserInfo)
    return result.data
  }

  throw new Error('登录失败')
}

function mockLogin(userInfo) {
  return new Promise((resolve) => {
    wx.showLoading({
      title: '登录中...',
      mask: true
    })

    setTimeout(() => {
      wx.hideLoading()

      const mockData = {
        token: 'mock_token_' + Date.now(),
        userInfo: userInfo || {
          nickName: '运动达人',
          avatarUrl: '/images/default-avatar.png',
          userId: 'user_' + Date.now()
        }
      }

      app.setLoginInfo(mockData.token, mockData.userInfo)
      feedStore.setCurrentUser(mockData.userInfo)

      resolve(mockData)
    }, 1000)
  })
}

async function signIn() {
  if (dataSource.USE_MOCK) {
    const userInfo = await getUserProfileWithFallback()
    return mockLogin(userInfo)
  }
  return realLogin()
}

function logout() {
  return new Promise((resolve) => {
    app.clearLoginInfo()
    wx.showToast({
      title: '已退出登录',
      icon: 'success'
    })
    resolve()
  })
}

function checkLogin() {
  return app.isLoggedIn()
}

function requireLogin(callback) {
  if (checkLogin()) {
    callback && callback()
  } else {
    wx.showModal({
      title: '提示',
      content: '请先登录后再进行操作',
      confirmText: '去登录',
      success: (res) => {
        if (res.confirm) {
          wx.navigateTo({
            url: '/pages/login/login'
          })
        }
      }
    })
  }
}

module.exports = {
  wxLogin,
  getUserProfile,
  signIn,
  realLogin,
  mockLogin,
  logout,
  checkLogin,
  requireLogin
}
