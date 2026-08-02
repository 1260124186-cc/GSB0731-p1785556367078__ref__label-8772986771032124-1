// pages/post/post.js
const feedStore = require('../../utils/feedStore')
const session = require('../../utils/sessionStore')
const { sportTypes, chooseImage, showToast, showConfirm } = require('../../utils/util')

Page({
  data: {
    content: '',
    images: [],
    maxImages: 9,
    sportTypes: sportTypes,
    selectedSportType: null,
    showSportPicker: false,
    isSubmitting: false,
    isLoggedIn: false
  },

  onShow() {
    // 设置自定义 tabBar 选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 1
      })
    }
    // tab 页的 onShow 已覆盖首次进入与每次切入，登录校验只在这里做一次，避免与 onLoad 重复弹窗
    this.checkLoginStatus()
  },

  // 检查登录状态
  checkLoginStatus() {
    const isLoggedIn = session.isLoggedIn()
    this.setData({ isLoggedIn })

    // 已登录，或拦截弹窗已在展示中，都不再重复弹
    if (isLoggedIn || this.loginModalShown) return

    this.loginModalShown = true
    wx.showModal({
      title: '提示',
      content: '请先登录后再发布动态',
      confirmText: '去登录',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          wx.navigateTo({
            url: '/pages/login/login'
          })
        } else {
          wx.switchTab({
            url: '/pages/feed/feed'
          })
        }
      },
      complete: () => {
        this.loginModalShown = false
      }
    })
  },

  // 内容输入
  onContentInput(e) {
    this.setData({
      content: e.detail.value
    })
  },

  // 选择图片
  async handleChooseImage() {
    const remainCount = this.data.maxImages - this.data.images.length
    if (remainCount <= 0) {
      showToast('最多只能上传9张图片')
      return
    }

    try {
      const tempFiles = await chooseImage(remainCount)
      this.setData({
        images: [...this.data.images, ...tempFiles]
      })
    } catch (error) {
      console.error('选择图片失败:', error)
    }
  },

  // 删除图片
  handleRemoveImage(e) {
    const index = e.currentTarget.dataset.index
    const images = [...this.data.images]
    images.splice(index, 1)
    this.setData({ images })
  },

  // 预览图片
  handlePreviewImage(e) {
    const current = e.currentTarget.dataset.url
    wx.previewImage({
      urls: this.data.images,
      current
    })
  },

  // 显示运动类型选择器
  showSportTypePicker() {
    this.setData({
      showSportPicker: true
    })
  },

  // 隐藏运动类型选择器
  hideSportTypePicker() {
    this.setData({
      showSportPicker: false
    })
  },

  // 选择运动类型
  selectSportType(e) {
    const sportType = e.currentTarget.dataset.type
    this.setData({
      selectedSportType: sportType,
      showSportPicker: false
    })
  },

  // 验证表单
  validateForm() {
    if (!this.data.content.trim()) {
      showToast('请输入动态内容')
      return false
    }
    if (this.data.content.trim().length < 5) {
      showToast('内容至少需要5个字')
      return false
    }
    if (!this.data.selectedSportType) {
      showToast('请选择运动类型')
      return false
    }
    return true
  },

  // 发布动态
  async handleSubmit() {
    if (!this.data.isLoggedIn) {
      session.requireLogin()
      return
    }

    if (!this.validateForm()) return
    if (this.data.isSubmitting) return

    this.setData({ isSubmitting: true })

    try {
      const userInfo = session.getCurrentUser() || {}
      const postData = {
        content: this.data.content.trim(),
        images: this.data.images,
        sportType: this.data.selectedSportType.id,
        sportTypeName: this.data.selectedSportType.name,
        author: {
          userId: userInfo.userId || 'user_' + Date.now(),
          nickName: userInfo.nickName,
          avatarUrl: userInfo.avatarUrl
        }
      }

      // 经由 store 发布，发布成功后 store 会广播通知列表页刷新
      await feedStore.publishFeed(postData)

      wx.showToast({
        title: '发布成功',
        icon: 'success'
      })

      // 清空表单
      this.setData({
        content: '',
        images: [],
        selectedSportType: null
      })

      // 延迟跳转到动态列表
      setTimeout(() => {
        wx.switchTab({
          url: '/pages/feed/feed'
        })
      }, 1500)
    } catch (error) {
      console.error('发布失败:', error)
      showToast('发布失败，请重试')
    } finally {
      this.setData({ isSubmitting: false })
    }
  },

  // 返回确认
  async onUnload() {
    if (this.data.content || this.data.images.length > 0) {
      // 有内容时提示用户
      // 注意：onUnload中无法阻止页面卸载，这里仅作为参考
    }
  }
})
