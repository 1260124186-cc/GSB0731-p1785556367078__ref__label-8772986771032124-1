// utils/sessionStore.js - 登录会话层
//
// 统一收口“登录校验、需要登录的操作拦截、退出登录”，
// 并在退出登录时联动 feedStore 清理用户数据，避免各页面各自处理会话逻辑。
//
// 底层的微信登录能力（wx.login / getUserProfile / mockLogin）仍在 utils/auth.js，
// 本层只做会话状态与业务副作用的编排。

const auth = require('./auth')
const feedStore = require('./feedStore')

// 登录数据源开关：true = 走模拟登录，false = 走真实微信登录换 token
// 与 feedService.USE_MOCK 相互独立，允许「真实登录 + 模拟数据」等组合。
const USE_MOCK = true

/**
 * 是否已登录
 */
function isLoggedIn() {
  return auth.checkLogin()
}

/**
 * 当前登录用户信息
 */
function getCurrentUser() {
  return getApp().globalData.userInfo || null
}

/**
 * 登录：可切 mock / 真实流程
 * @param {Object} [userInfo] 页面在点击手势中已取得的用户信息，两种流程都会复用
 */
function login(userInfo) {
  return USE_MOCK ? auth.mockLogin(userInfo) : auth.login(userInfo)
}

/**
 * 主动退出登录：清理会话 + 清理用户产生的动态数据
 */
async function logout() {
  await auth.logout()
  feedStore.clearUserData()
}

/**
 * 会话失效（如 401）统一出口：
 * 清理登录态与用户数据（广播 reset），提示并跳转登录页。
 * 由 utils/request.js 在收到 401 时调用，保证与主动退出走同一套清理逻辑。
 */
function handleUnauthorized() {
  getApp().clearLoginInfo()
  // 与主动退出一致：清理数据源里的用户动态并广播，让各页面回到未登录态
  feedStore.clearUserData()
  wx.showToast({
    title: '登录已过期，请重新登录',
    icon: 'none'
  })
  setTimeout(() => {
    wx.navigateTo({
      url: '/pages/login/login'
    })
  }, 1500)
}

/**
 * 需要登录才能执行的操作；未登录时弹窗引导登录
 * @param {Function} callback 已登录时执行
 */
function requireLogin(callback) {
  return auth.requireLogin(callback)
}

module.exports = {
  USE_MOCK,
  isLoggedIn,
  getCurrentUser,
  login,
  logout,
  handleUnauthorized,
  requireLogin
}
