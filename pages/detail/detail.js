// pages/detail/detail.js
const { mockGetFeedDetail, mockGetComments, mockToggleLike, mockAddComment, updateUserPublishedFeed } = require('../../utils/api')
const { relativeTime, showToast } = require('../../utils/util')
const { checkLogin, requireLogin } = require('../../utils/auth')

const app = getApp()

Page({
  data: {
    feedId: '',
    feedDetail: null,
    comments: [],
    commentPage: 1,
    commentPageSize: 20,
    hasMoreComments: true,
    isLoadingComments: false,
    isLiking: false,
    isLoggedIn: false,
    
    // 评论输入
    commentText: '',
    showCommentInput: false,
    inputFocus: false,
    
    // 记录是否有数据变更，用于同步回列表
    hasDataChanged: false,
    originalLikeCount: 0,
    originalCommentCount: 0
  },

  onLoad(options) {
    const feedId = options.id
    const fromMyFeeds = options.fromMyFeeds === 'true'
    const fromList = options.fromList === 'true'
    
    if (!feedId) {
      showToast('动态不存在')
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }

    this.setData({
      feedId,
      isLoggedIn: checkLogin()
    })

    // 如果是从列表或我的动态进入，优先使用 storage 中的数据
    if (fromMyFeeds || fromList) {
      const cachedFeed = wx.getStorageSync('currentFeedDetail')
      if (cachedFeed && cachedFeed.id === feedId) {
        this.setData({
          feedDetail: {
            ...cachedFeed,
            createTimeText: relativeTime(cachedFeed.createTime)
          }
        })
        wx.removeStorageSync('currentFeedDetail')
        this.loadComments()
        return
      }
    }

    this.loadFeedDetail()
    this.loadComments()
  },

  onShow() {
    this.setData({
      isLoggedIn: checkLogin()
    })
  },

  // 页面卸载时同步数据到列表
  onUnload() {
    if (this.data.hasDataChanged && this.data.feedDetail) {
      const changedData = {
        id: this.data.feedId,
        isLiked: this.data.feedDetail.isLiked,
        likeCount: this.data.feedDetail.likeCount,
        commentCount: this.data.comments.length
      }
      
      // 存储变更的数据，供列表页读取
      wx.setStorageSync('feedDetailChanged', changedData)
      // 标记需要刷新列表
      wx.setStorageSync('needSyncFeedData', true)
      
      // 同步更新用户发布的动态数据
      updateUserPublishedFeed(this.data.feedId, {
        isLiked: changedData.isLiked,
        likeCount: changedData.likeCount,
        commentCount: changedData.commentCount
      })
    }
  },

  // 加载动态详情
  async loadFeedDetail() {
    try {
      const result = await mockGetFeedDetail(this.data.feedId)
      if (result.code === 0) {
        this.setData({
          feedDetail: {
            ...result.data,
            createTimeText: relativeTime(result.data.createTime)
          }
        })
      }
    } catch (error) {
      console.error('加载详情失败:', error)
      showToast('加载失败')
    }
  },

  // 加载评论列表
  async loadComments(isRefresh = false) {
    if (this.data.isLoadingComments) return
    if (!isRefresh && !this.data.hasMoreComments) return

    this.setData({ isLoadingComments: true })

    try {
      const page = isRefresh ? 1 : this.data.commentPage
      const result = await mockGetComments(this.data.feedId, {
        page,
        pageSize: this.data.commentPageSize
      })

      if (result.code === 0) {
        const comments = result.data.list.map(item => ({
          ...item,
          createTimeText: relativeTime(item.createTime)
        }))

        if (isRefresh) {
          this.setData({
            comments,
            commentPage: 2,
            hasMoreComments: result.data.hasMore
          })
        } else {
          this.setData({
            comments: [...this.data.comments, ...comments],
            commentPage: page + 1,
            hasMoreComments: result.data.hasMore
          })
        }
      }
    } catch (error) {
      console.error('加载评论失败:', error)
    } finally {
      this.setData({ isLoadingComments: false })
    }
  },

  // 加载更多评论
  onReachBottom() {
    if (this.data.hasMoreComments && !this.data.isLoadingComments) {
      this.loadComments()
    }
  },

  // 点赞/取消点赞
  async handleLike() {
    if (!this.data.isLoggedIn) {
      requireLogin()
      return
    }

    if (this.data.isLiking) return

    const feed = this.data.feedDetail
    this.setData({ isLiking: true })

    try {
      const result = await mockToggleLike(feed.id, feed.isLiked)
      if (result.code === 0) {
        this.setData({
          'feedDetail.isLiked': !feed.isLiked,
          'feedDetail.likeCount': feed.isLiked ? feed.likeCount - 1 : feed.likeCount + 1,
          hasDataChanged: true
        })
      }
    } catch (error) {
      console.error('点赞失败:', error)
    } finally {
      this.setData({ isLiking: false })
    }
  },

  // 显示评论输入框
  showCommentInput() {
    if (!this.data.isLoggedIn) {
      requireLogin()
      return
    }

    this.setData({
      showCommentInput: true,
      inputFocus: true
    })
  },

  // 隐藏评论输入框
  hideCommentInput() {
    this.setData({
      showCommentInput: false,
      inputFocus: false
    })
  },

  // 评论输入
  onCommentInput(e) {
    this.setData({
      commentText: e.detail.value
    })
  },

  // 发送评论
  async sendComment() {
    const content = this.data.commentText.trim()
    if (!content) {
      showToast('请输入评论内容')
      return
    }

    try {
      const result = await mockAddComment(this.data.feedId, { content })
      if (result.code === 0) {
        // 添加到评论列表头部
        const newComment = {
          ...result.data,
          createTimeText: relativeTime(result.data.createTime)
        }
        
        const newComments = [newComment, ...this.data.comments]
        this.setData({
          comments: newComments,
          commentText: '',
          showCommentInput: false,
          inputFocus: false,
          'feedDetail.commentCount': newComments.length,
          hasDataChanged: true
        })

        showToast('评论成功')
      }
    } catch (error) {
      console.error('评论失败:', error)
      showToast('评论失败')
    }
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
