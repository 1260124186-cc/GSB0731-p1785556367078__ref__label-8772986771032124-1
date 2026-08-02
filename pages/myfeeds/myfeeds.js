// pages/myfeeds/myfeeds.js
const { getUserPublishedFeeds } = require('../../utils/api')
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
    
    this.loadFeedList()
  },

  onShow() {
    // 每次显示时重新加载数据，确保与其他页面同步
    this.loadFeedList()
  },

  // 加载动态列表 - 使用用户发布的动态
  loadFeedList() {
    this.setData({ isLoading: true })

    // 获取用户发布的动态
    const userFeeds = getUserPublishedFeeds()
    
    // 格式化数据
    const feedList = userFeeds.map(item => ({
      ...item,
      createTimeText: relativeTime(item.createTime),
      author: item.author || this.data.userInfo
    }))

    this.setData({
      feedList,
      isLoading: false,
      isRefreshing: false
    })
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.setData({ isRefreshing: true })
    this.loadFeedList()
    wx.stopPullDownRefresh()
  },

  // 跳转到动态详情
  goToDetail(e) {
    const index = e.currentTarget.dataset.index
    const feed = this.data.feedList[index]
    // 存储动态数据到 storage
    wx.setStorageSync('currentFeedDetail', feed)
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
