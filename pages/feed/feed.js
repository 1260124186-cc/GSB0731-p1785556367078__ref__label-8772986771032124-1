// pages/feed/feed.js
const { mockGetFeedList, mockToggleLike, updateUserPublishedFeed, updateMockFeedData } = require('../../utils/api')
const { relativeTime, sportTypes } = require('../../utils/util')
const { checkLogin } = require('../../utils/auth')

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
    this.checkLoginStatus()
    this.loadFeedList()
  },

  onShow() {
    // 设置自定义 tabBar 选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 0
      })
    }
    this.checkLoginStatus()
    // 如果有新发布的动态，刷新列表
    const needRefresh = wx.getStorageSync('needRefreshFeed')
    if (needRefresh) {
      wx.removeStorageSync('needRefreshFeed')
      this.refreshList()
      return
    }
    
    // 同步详情页的数据变更（点赞、评论）
    const needSync = wx.getStorageSync('needSyncFeedData')
    if (needSync) {
      wx.removeStorageSync('needSyncFeedData')
      const changedData = wx.getStorageSync('feedDetailChanged')
      if (changedData) {
        wx.removeStorageSync('feedDetailChanged')
        this.syncFeedData(changedData)
      }
    }
  },

  // 同步详情页的数据变更
  syncFeedData(changedData) {
    const { id, isLiked, likeCount, commentCount } = changedData
    const feedList = this.data.feedList
    const index = feedList.findIndex(item => item.id === id)
    
    if (index !== -1) {
      const key = `feedList[${index}]`
      this.setData({
        [key]: {
          ...feedList[index],
          isLiked,
          likeCount,
          commentCount
        }
      })
    }
    
    // 更新用户发布的动态数据
    updateUserPublishedFeed(id, {
      isLiked,
      likeCount,
      commentCount
    })
    
    // 更新模拟数据的缓存
    updateMockFeedData(id, {
      isLiked,
      likeCount,
      commentCount
    })
  },

  // 检查登录状态
  checkLoginStatus() {
    this.setData({
      isLoggedIn: checkLogin()
    })
  },

  // 加载动态列表
  async loadFeedList(isRefresh = false) {
    if (this.data.isLoading) return
    if (!isRefresh && !this.data.hasMore) return

    this.setData({ isLoading: true })

    try {
      const page = isRefresh ? 1 : this.data.page
      const result = await mockGetFeedList({
        page,
        pageSize: this.data.pageSize,
        sportType: this.data.currentSportType || undefined
      })

      if (result.code === 0) {
        let feedList = result.data.list.map(item => ({
          ...item,
          createTimeText: relativeTime(item.createTime)
        }))

        if (isRefresh) {
          this.setData({
            feedList,
            page: 2,
            hasMore: result.data.hasMore
          })
        } else {
          this.setData({
            feedList: [...this.data.feedList, ...feedList],
            page: page + 1,
            hasMore: result.data.hasMore
          })
        }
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
    this.setData({ isRefreshing: true })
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
    // 存储动态数据到 storage，供详情页读取
    wx.setStorageSync('currentFeedDetail', feed)
    wx.navigateTo({
      url: `/pages/detail/detail?id=${feed.id}&fromList=true`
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
      const result = await mockToggleLike(feed.id, feed.isLiked)
      if (result.code === 0) {
        const key = `feedList[${index}]`
        this.setData({
          [key]: {
            ...feed,
            isLiked: !feed.isLiked,
            likeCount: feed.isLiked ? feed.likeCount - 1 : feed.likeCount + 1
          }
        })
      }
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
