// pages/login/login.js
const { signIn, checkLogin } = require('../../utils/auth')

Page({
  data: {
    isLoading: false,
    agreed: false
  },

  onLoad() {
    if (checkLogin()) {
      this.navigateToHome()
    }
  },

  toggleAgreement() {
    this.setData({
      agreed: !this.data.agreed
    })
  },

  async handleLogin() {
    if (!this.data.agreed) {
      wx.showToast({
        title: '请先同意用户协议',
        icon: 'none'
      })
      return
    }

    if (this.data.isLoading) return

    this.setData({ isLoading: true })

    try {
      await signIn()

      wx.showToast({
        title: '登录成功',
        icon: 'success'
      })

      setTimeout(() => {
        this.navigateToHome()
      }, 1500)
    } catch (error) {
      console.error('登录失败:', error)
      wx.showToast({
        title: '登录失败，请重试',
        icon: 'none'
      })
      this.setData({ isLoading: false })
    }
  },

  navigateToHome() {
    wx.switchTab({
      url: '/pages/feed/feed'
    })
  },

  viewUserAgreement() {
    wx.showModal({
      title: '用户协议',
      content: '欢迎使用运动社区！\n\n1. 请文明发言，尊重他人\n2. 禁止发布违法违规内容\n3. 保护个人隐私信息\n4. 真实分享运动经历\n\n如有疑问请联系客服。',
      showCancel: false
    })
  },

  viewPrivacyPolicy() {
    wx.showModal({
      title: '隐私政策',
      content: '我们重视您的隐私保护！\n\n1. 仅收集必要的用户信息\n2. 信息仅用于提供服务\n3. 不会泄露您的个人信息\n4. 您可随时删除账户数据\n\n如有疑问请联系客服。',
      showCancel: false
    })
  }
})
