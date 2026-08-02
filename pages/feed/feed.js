// pages/feed/feed.js
const feedStore = require('../../utils/feedStore')
const session = require('../../utils/sessionStore')
const { relativeTime, sportTypes } = require('../../utils/util')

Page({
  data: {
    feedList: [],
    page: 1,
    pageSize: 10,
    hasMore: true,
    isLoading: false,
    isRefreshing: false,
    sportTypes: sportTypes,
    currentSportType: 0, // 0表示全部
    isLoggedIn: false
  },

  onLoad() {
    // 订阅数据源变更：详情页点赞/评论、发布动态都会经此就地刷新，无需 Storage 标记
    this.unsubscribe = feedStore.subscribe(this.onStoreChange.bind(this))
    this.checkLoginStatus()
    this.loadFeedList(true)
  },

  onUnload() {
    if (this.unsubscribe) this.unsubscribe()
  },

  onShow() {
    // 设置自定义 tabBar 选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 0
      })
    }
    this.checkLoginStatus()
    // 发布后需要整表刷新（新动态置顶）
    if (this.pendingRefresh) {
      this.pendingRefresh = false
      this.refreshList()
    }
  },

  // 响应数据源变更
  onStoreChange(event) {
    if (event.type === 'publish') {
      // 页面可见时立即刷新，不可见时标记待刷新
      if (this.isActive()) {
        this.refreshList()
      } else {
        this.pendingRefresh = true
      }
      return
    }
    if (event.type === 'update' && event.feed) {
      this.applyFeedUpdate(event.feed)
      return
    }
    if (event.type === 'reset') {
      this.refreshList()
    }
  },

  // 将单条动态的最新状态就地合并进列表
  applyFeedUpdate(feed) {
    const index = this.data.feedList.findIndex(item => item.id === feed.id)
    if (index === -1) return
    this.setData({
      [`feedList[${index}]`]: {
        ...this.data.feedList[index],
        isLiked: feed.isLiked,
        likeCount: feed.likeCount,
        commentCount: feed.commentCount
      }
    })
  },

  isActive() {
    const pages = getCurrentPages()
    return pages.length > 0 && pages[pages.length - 1] === this
  },

  // 检查登录状态
  checkLoginStatus() {
    this.setData({
      isLoggedIn: session.isLoggedIn()
    })
  },

  // 加载动态列表
  async loadFeedList(isRefresh = false) {
    if (this.data.isLoading) return
    if (!isRefresh && !this.data.hasMore) return

    this.setData({ isLoading: true })

    try {
      const page = isRefresh ? 1 : this.data.page
      const result = await feedStore.loadFeedList({
        page,
        pageSize: this.data.pageSize,
        sportType: this.data.currentSportType || undefined
      })

      const feedList = result.list.map(item => ({
        ...item,
        createTimeText: relativeTime(item.createTime)
      }))

      if (isRefresh) {
        this.setData({
          feedList,
          page: 2,
          hasMore: result.hasMore
        })
      } else {
        this.setData({
          feedList: [...this.data.feedList, ...feedList],
          page: page + 1,
          hasMore: result.hasMore
        })
      }
    } catch (error) {
      console.error('加载动态失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({
        isLoading: false,
        isRefreshing: false
      })
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.refreshList()
  },

  // 刷新列表
  async refreshList() {
    this.setData({ isRefreshing: true, hasMore: true })
    await this.loadFeedList(true)
    wx.stopPullDownRefresh()
  },

  // 上拉加载更多
  onReachBottom() {
    if (this.data.hasMore && !this.data.isLoading) {
      this.loadFeedList()
    }
  },

  // 切换运动类型筛选
  onSportTypeChange(e) {
    const sportType = parseInt(e.currentTarget.dataset.type)
    if (sportType === this.data.currentSportType) return

    // 切换筛选后页码重置、列表清空，再从第一页加载
    this.setData({
      currentSportType: sportType,
      feedList: [],
      page: 1,
      hasMore: true
    })
    this.loadFeedList(true)
  },

  // 跳转到动态详情
  goToDetail(e) {
    const index = e.currentTarget.dataset.index
    const feed = this.data.feedList[index]
    wx.navigateTo({
      url: `/pages/detail/detail?id=${feed.id}`
    })
  },

  // 点赞/取消点赞
  async handleLike(e) {
    if (!this.data.isLoggedIn) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    const index = e.currentTarget.dataset.index
    const feed = this.data.feedList[index]

    try {
      // store 会写入服务端权威值并广播，onStoreChange 负责就地更新视图
      await feedStore.toggleLike(feed.id)
    } catch (error) {
      console.error('点赞失败:', error)
    }
  },

  // 预览图片
  previewImage(e) {
    const { urls, current } = e.currentTarget.dataset
    wx.previewImage({
      urls,
      current
    })
  },

  // 跳转到登录页
  goToLogin() {
    wx.navigateTo({
      url: '/pages/login/login'
    })
  }
})
