// utils/auth.js - 用户认证模块

const { post } = require('./request')

function getAppSafe() {
  try {
    return getApp()
  } catch (e) {
    return null
  }
}

/**
 * 微信登录获取code
 */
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

/**
 * 获取用户信息（需要用户授权）
 */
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

/**
 * 登录流程（真实后端）
 * 1. 调用wx.login获取code
 * 2. 获取用户信息
 * 3. 发送到后端换取token
 */
async function login() {
  try {
    const code = await wxLogin()
    const userInfo = await getUserProfile()
    const result = await post('/api/user/login', {
      code: code,
      userInfo: userInfo
    }, {
      needAuth: false,
      loadingText: '登录中...'
    })

    if (result.data) {
      const app = getAppSafe()
      if (app && app.setLoginInfo) {
        app.setLoginInfo(result.data.token, result.data.userInfo || userInfo)
      }
      return result.data
    }

    throw new Error('登录失败')
  } catch (error) {
    console.error('登录失败:', error)
    throw error
  }
}

/**
 * 模拟登录（开发测试用）
 */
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

      const app = getAppSafe()
      if (app && app.setLoginInfo) {
        app.setLoginInfo(mockData.token, mockData.userInfo)
      }

      resolve(mockData)
    }, 1000)
  })
}

/**
 * 退出登录
 */
function logout() {
  return new Promise((resolve) => {
    const app = getAppSafe()
    if (app && app.clearLoginInfo) {
      app.clearLoginInfo()
    } else {
      wx.removeStorageSync('token')
      wx.removeStorageSync('userInfo')
    }
    // 退出时清理动态模块状态，防止数据串号
    try {
      require('./feed-store').reset()
    } catch (e) {}
    wx.showToast({
      title: '已退出登录',
      icon: 'success'
    })
    resolve()
  })
}

/**
 * 检查登录状态
 */
function checkLogin() {
  const app = getAppSafe()
  if (app && typeof app.isLoggedIn === 'function') {
    return app.isLoggedIn()
  }
  return !!wx.getStorageSync('token')
}

/**
 * 需要登录才能执行的操作
 */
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
  login,
  mockLogin,
  logout,
  checkLogin,
  requireLogin
}
