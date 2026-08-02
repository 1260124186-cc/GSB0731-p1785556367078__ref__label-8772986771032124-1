// pages/myfeeds/myfeeds.js
const feedStore = require('../../utils/feedStore')
const { relativeTime } = require('../../utils/util')
const { checkLogin } = require('../../utils/auth')

const app = getApp()

Page({
  data: {
    feedList: [],
    isLoading: false,
    isRefreshing: false,
    userInfo: null
  },

  onLoad() {
    const isLoggedIn = checkLogin()
    if (!isLoggedIn) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }

    this.setData({
      userInfo: app.globalData.userInfo
    })

    this.seenListVersion = feedStore.getListVersion()
    this.seenDataVersion = feedStore.getDataVersion()
    this.loadFeedList()
  },

  onShow() {
    // 数据有变化（发布 / 详情页点赞评论 / 退出登录）时才重新加载，避免重复加载
    if (feedStore.getListVersion() !== this.seenListVersion ||
        feedStore.getDataVersion() !== this.seenDataVersion) {
      this.loadFeedList()
    }
  },

  // 加载动态列表 - 从数据层获取当前用户发布的动态
  async loadFeedList() {
    if (this.data.isLoading) return
    this.setData({ isLoading: true })

    try {
      const list = await feedStore.fetchUserFeeds()
      if (!list) {
        // 会话已失效，结果作废
        this.setData({ isLoading: false, isRefreshing: false })
        return
      }

      const feedList = list.map(item => ({
        ...item,
        createTimeText: relativeTime(item.createTime),
        author: item.author || this.data.userInfo
      }))

      this.seenListVersion = feedStore.getListVersion()
      this.seenDataVersion = feedStore.getDataVersion()

      this.setData({
        feedList,
        isLoading: false,
        isRefreshing: false
      })
    } catch (error) {
      console.error('加载我的动态失败:', error)
      this.setData({
        isLoading: false,
        isRefreshing: false
      })
    }
  },

  // 下拉刷新
  async onPullDownRefresh() {
    this.setData({ isRefreshing: true })
    await this.loadFeedList()
    wx.stopPullDownRefresh()
  },

  // 跳转到动态详情
  goToDetail(e) {
    const index = e.currentTarget.dataset.index
    const feed = this.data.feedList[index]
    wx.navigateTo({
      url: `/pages/detail/detail?id=${feed.id}&fromMyFeeds=true`
    })
  },

  // 预览图片
  previewImage(e) {
    const { urls, current } = e.currentTarget.dataset
    wx.previewImage({
      urls,
      current
    })
  }
})
