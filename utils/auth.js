// utils/auth.js - 用户认证模块

const { post } = require('./request')
const feedStore = require('./feedStore')

const app = getApp()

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
 * 登录流程
 * 1. 调用wx.login获取code
 * 2. 获取用户信息
 * 3. 发送到后端换取token
 */
async function login() {
  try {
    // 获取微信登录code
    const code = await wxLogin()
    
    // 获取用户信息
    const userInfo = await getUserProfile()
    
    // 发送到后端登录
    const result = await post('/api/user/login', {
      code: code,
      userInfo: userInfo
    }, {
      needAuth: false,
      loadingText: '登录中...'
    })

    // 保存登录信息
    if (result.data) {
      app.setLoginInfo(result.data.token, result.data.userInfo || userInfo)
      feedStore.beginSession() // 开启新会话，丢弃旧账号的在途请求与缓存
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
 * 当后端API未就绪时使用
 */
function mockLogin(userInfo) {
  return new Promise((resolve) => {
    // 模拟网络延迟
    wx.showLoading({
      title: '登录中...',
      mask: true
    })
    
    setTimeout(() => {
      wx.hideLoading()
      
      // 模拟登录数据
      const mockData = {
        token: 'mock_token_' + Date.now(),
        userInfo: userInfo || {
          nickName: '运动达人',
          avatarUrl: '/images/default-avatar.png',
          userId: 'user_' + Date.now()
        }
      }
      
      // 保存登录信息
      app.setLoginInfo(mockData.token, mockData.userInfo)
      feedStore.beginSession() // 开启新会话，丢弃旧账号的在途请求与缓存

      resolve(mockData)
    }, 1000)
  })
}

/**
 * 退出登录
 */
function logout() {
  return new Promise((resolve) => {
    app.clearLoginInfo()
    // 清空数据层中的用户动态数据，避免下个账号看到旧数据
    feedStore.clearAll()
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
  return app.isLoggedIn()
}

/**
 * 需要登录才能执行的操作
 * @param {Function} callback 登录后执行的回调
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
