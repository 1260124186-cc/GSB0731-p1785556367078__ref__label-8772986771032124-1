// pages/post/post.js
const feedStore = require('../../utils/feed-store')
const { sportTypes, chooseImage, showToast } = require('../../utils/util')
const { checkLogin, requireLogin } = require('../../utils/auth')

const app = getApp()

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

  onLoad() {
    this.checkLoginStatus()
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 1
      })
    }
    this.checkLoginStatus()
  },

  checkLoginStatus() {
    const isLoggedIn = checkLogin()
    this.setData({ isLoggedIn })

    if (!isLoggedIn) {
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
        }
      })
    }
  },

  onContentInput(e) {
    this.setData({
      content: e.detail.value
    })
  },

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

  handleRemoveImage(e) {
    const index = e.currentTarget.dataset.index
    const images = [...this.data.images]
    images.splice(index, 1)
    this.setData({ images })
  },

  handlePreviewImage(e) {
    const current = e.currentTarget.dataset.url
    wx.previewImage({
      urls: this.data.images,
      current
    })
  },

  showSportTypePicker() {
    this.setData({
      showSportPicker: true
    })
  },

  hideSportTypePicker() {
    this.setData({
      showSportPicker: false
    })
  },

  selectSportType(e) {
    const sportType = e.currentTarget.dataset.type
    this.setData({
      selectedSportType: sportType,
      showSportPicker: false
    })
  },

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

  async handleSubmit() {
    if (!this.data.isLoggedIn) {
      requireLogin()
      return
    }

    if (!this.validateForm()) return
    if (this.data.isSubmitting) return

    this.setData({ isSubmitting: true })

    try {
      const userInfo = app.globalData.userInfo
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

      const result = await feedStore.publishFeed(postData)

      if (result) {
        wx.showToast({
          title: '发布成功',
          icon: 'success'
        })

        this.setData({
          content: '',
          images: [],
          selectedSportType: null
        })

        setTimeout(() => {
          wx.switchTab({
            url: '/pages/feed/feed'
          })
        }, 1500)
      }
    } catch (error) {
      console.error('发布失败:', error)
      showToast('发布失败，请重试')
    } finally {
      this.setData({ isSubmitting: false })
    }
  },

  onUnload() {
    if (this.data.content || this.data.images.length > 0) {
      // 有内容时仅作记录参考
    }
  }
})
