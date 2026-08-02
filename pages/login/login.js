// pages/login/login.js
const session = require('../../utils/sessionStore')

Page({
  data: {
    isLoading: false,
    agreed: false // 是否同意用户协议
  },

  onLoad() {
    // 如果已登录，直接跳转到首页
    if (session.isLoggedIn()) {
      this.navigateToHome()
    }
  },

  // 切换同意协议状态
  toggleAgreement() {
    this.setData({
      agreed: !this.data.agreed
    })
  },

  // 微信一键登录
  async handleLogin() {
    if (!this.data.agreed) {
      wx.showToast({
        title: '请先同意用户协议',
        icon: 'none'
      })
      return
    }

    // 防止重复点击
    if (this.data.isLoading) return

    this.setData({ isLoading: true })

    try {
      // 获取用户信息并登录
      // 这里使用模拟登录，实际项目中应使用真实的登录流程
      const userInfo = await this.getUserProfile()
      await session.login(userInfo)
      
      wx.showToast({
        title: '登录成功',
        icon: 'success'
      })

      // 登录成功后跳转，不重置 isLoading 状态防止重复点击
      setTimeout(() => {
        this.navigateToHome()
      }, 1500)
    } catch (error) {
      console.error('登录失败:', error)
      wx.showToast({
        title: '登录失败，请重试',
        icon: 'none'
      })
      // 只在失败时重置状态，允许用户重试
      this.setData({ isLoading: false })
    }
  },

  // 获取用户信息
  getUserProfile() {
    return new Promise((resolve, reject) => {
      wx.getUserProfile({
        desc: '用于完善用户资料',
        success: (res) => {
          resolve(res.userInfo)
        },
        fail: (err) => {
          // 如果用户拒绝授权，使用默认信息
          resolve({
            nickName: '运动达人',
            avatarUrl: '/images/default-avatar.png'
          })
        }
      })
    })
  },

  // 跳转到首页
  navigateToHome() {
    wx.switchTab({
      url: '/pages/feed/feed'
    })
  },

  // 查看用户协议
  viewUserAgreement() {
    wx.showModal({
      title: '用户协议',
      content: '欢迎使用运动社区！\n\n1. 请文明发言，尊重他人\n2. 禁止发布违法违规内容\n3. 保护个人隐私信息\n4. 真实分享运动经历\n\n如有疑问请联系客服。',
      showCancel: false
    })
  },

  // 查看隐私政策
  viewPrivacyPolicy() {
    wx.showModal({
      title: '隐私政策',
      content: '我们重视您的隐私保护！\n\n1. 仅收集必要的用户信息\n2. 信息仅用于提供服务\n3. 不会泄露您的个人信息\n4. 您可随时删除账户数据\n\n如有疑问请联系客服。',
      showCancel: false
    })
  }
})
