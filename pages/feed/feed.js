// pages/feed/feed.js
const feedStore = require('../../utils/feedStore')
const { relativeTime, sportTypes } = require('../../utils/util')
const { checkLogin } = require('../../utils/auth')

const PAGE_SIZE = 10

Page({
  data: {
    feedList: [],
    hasMore: true,
    isLoading: false,
    isRefreshing: false,
    sportTypes: sportTypes,
    currentSportType: 0, // 0表示全部
    isLoggedIn: false
  },

  onLoad() {
    // 分页器绑定当前筛选类型，负责页码、防重复加载与竞态处理
    this.feedPager = feedStore.createFeedPager({ pageSize: PAGE_SIZE, sportType: 0 })
    this.refreshSeq = 0 // 刷新请求序号，标识最新一次刷新
    this.seenListVersion = feedStore.getListVersion()
    this.seenDataVersion = feedStore.getDataVersion()
    this.checkLoginStatus()
    this.refreshList()
  },

  onShow() {
    // 设置自定义 tabBar 选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 0
      })
    }
    this.checkLoginStatus()

    // 通过版本号感知数据变化：
    // listVersion 变化（发布了新动态 / 退出登录清空数据）→ 整体刷新
    // dataVersion 变化（详情页点赞 / 评论）→ 用最新状态就地同步列表项
    if (feedStore.getListVersion() !== this.seenListVersion) {
      this.seenListVersion = feedStore.getListVersion()
      this.refreshList()
    } else if (feedStore.getDataVersion() !== this.seenDataVersion) {
      this.seenDataVersion = feedStore.getDataVersion()
      this.syncFeedsFromStore()
    }
  },

  // 用数据层中的最新状态覆盖当前列表项（点赞数、评论数、点赞状态）
  syncFeedsFromStore() {
    let changed = false
    const feedList = this.data.feedList.map(item => {
      const latest = feedStore.getFeed(item.id)
      if (latest && (
        latest.isLiked !== item.isLiked ||
        latest.likeCount !== item.likeCount ||
        latest.commentCount !== item.commentCount
      )) {
        changed = true
        return {
          ...item,
          isLiked: latest.isLiked,
          likeCount: latest.likeCount,
          commentCount: latest.commentCount
        }
      }
      return item
    })
    if (changed) {
      this.setData({ feedList })
    }
  },

  // 补充展示字段
  decorate(list) {
    return list.map(item => ({
      ...item,
      createTimeText: relativeTime(item.createTime)
    }))
  },

  // 检查登录状态
  checkLoginStatus() {
    this.setData({
      isLoggedIn: checkLogin()
    })
  },

  // 刷新列表（回到第一页）
  async refreshList() {
    const pager = this.feedPager
    const requestId = ++this.refreshSeq
    this.setData({ isLoading: true, isRefreshing: true })

    try {
      const list = await pager.refresh()
      // 请求期间筛选已切换（分页器被替换）或已有更新的刷新，丢弃本次结果
      if (pager !== this.feedPager || requestId !== this.refreshSeq) return
      if (list) {
        this.setData({
          feedList: this.decorate(list),
          hasMore: pager.hasMore
        })
        // 用数据层权威状态校正列表（拉取期间可能有点赞/评论变更）
        this.syncFeedsFromStore()
        this.seenListVersion = feedStore.getListVersion()
        this.seenDataVersion = feedStore.getDataVersion()
      }
    } catch (error) {
      if (pager === this.feedPager && requestId === this.refreshSeq) {
        console.error('加载动态失败:', error)
        wx.showToast({
          title: '加载失败',
          icon: 'none'
        })
      }
    } finally {
      if (pager === this.feedPager && requestId === this.refreshSeq) {
        this.setData({
          isLoading: false,
          isRefreshing: false
        })
        wx.stopPullDownRefresh()
      }
    }
  },

  // 加载下一页
  async loadMore() {
    if (this.data.isLoading || !this.data.hasMore) return
    const pager = this.feedPager
    this.setData({ isLoading: true })

    try {
      const list = await pager.loadMore()
      // 请求期间筛选已切换（分页器被替换），丢弃本次结果
      if (pager !== this.feedPager) return
      if (list) {
        this.setData({
          feedList: [...this.data.feedList, ...this.decorate(list)],
          hasMore: pager.hasMore
        })
        // 用数据层权威状态校正列表（拉取期间可能有点赞/评论变更）
        this.syncFeedsFromStore()
      }
    } catch (error) {
      if (pager === this.feedPager) {
        console.error('加载动态失败:', error)
        wx.showToast({
          title: '加载失败',
          icon: 'none'
        })
      }
    } finally {
      if (pager === this.feedPager) {
        this.setData({ isLoading: false })
      }
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.refreshList()
  },

  // 上拉加载更多
  onReachBottom() {
    if (this.data.hasMore && !this.data.isLoading) {
      this.loadMore()
    }
  },

  // 切换运动类型筛选
  onSportTypeChange(e) {
    const sportType = parseInt(e.currentTarget.dataset.type)
    if (sportType === this.data.currentSportType) return

    this.setData({
      currentSportType: sportType,
      feedList: [],
      hasMore: true
    })
    // 重新创建分页器：页码重置，旧筛选条件下进行中的请求结果自动失效
    this.feedPager = feedStore.createFeedPager({ pageSize: PAGE_SIZE, sportType })
    this.refreshList()
  },

  // 跳转到动态详情
  goToDetail(e) {
    const index = e.currentTarget.dataset.index
    const feed = this.data.feedList[index]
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
      const latest = await feedStore.toggleLike(feed.id, feed.isLiked)
      if (!latest) return // 会话已失效，结果作废
      const key = `feedList[${index}]`
      this.setData({
        [key]: {
          ...feed,
          isLiked: latest.isLiked,
          likeCount: latest.likeCount
        }
      })
      this.seenDataVersion = feedStore.getDataVersion()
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
