// pages/detail/detail.js
const feedStore = require('../../utils/feedStore')
const session = require('../../utils/sessionStore')
const { relativeTime, showToast } = require('../../utils/util')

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
    inputFocus: false
  },

  onLoad(options) {
    const feedId = options.id

    if (!feedId) {
      showToast('动态不存在')
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }

    this.setData({
      feedId,
      isLoggedIn: session.isLoggedIn()
    })

    // 优先用数据源里已有的实体即时渲染，避免白屏
    const cached = feedStore.getFeed(feedId)
    if (cached) {
      this.setData({
        feedDetail: {
          ...cached,
          createTimeText: relativeTime(cached.createTime)
        }
      })
    }

    this.loadFeedDetail()
    this.loadComments(true)
  },

  onShow() {
    this.setData({
      isLoggedIn: session.isLoggedIn()
    })
  },

  // 加载动态详情
  async loadFeedDetail() {
    try {
      const feed = await feedStore.loadFeedDetail(this.data.feedId)
      this.setData({
        feedDetail: {
          ...feed,
          createTimeText: relativeTime(feed.createTime)
        }
      })
    } catch (error) {
      console.error('加载详情失败:', error)
      if (!this.data.feedDetail) showToast('加载失败')
    }
  },

  // 加载评论列表
  async loadComments(isRefresh = false) {
    if (this.data.isLoadingComments) return
    if (!isRefresh && !this.data.hasMoreComments) return

    this.setData({ isLoadingComments: true })

    try {
      const page = isRefresh ? 1 : this.data.commentPage
      const result = await feedStore.loadComments(this.data.feedId, {
        page,
        pageSize: this.data.commentPageSize
      })

      const comments = result.list.map(item => ({
        ...item,
        createTimeText: relativeTime(item.createTime)
      }))

      const patch = {
        commentPage: page + 1,
        hasMoreComments: result.hasMore,
        isLoadingComments: false
      }
      if (isRefresh) {
        patch.comments = comments
      } else {
        patch.comments = [...this.data.comments, ...comments]
      }
      // 评论总数以服务端权威值为准，保证与列表页一致
      if (this.data.feedDetail && typeof result.total === 'number') {
        patch['feedDetail.commentCount'] = result.total
      }
      this.setData(patch)
    } catch (error) {
      console.error('加载评论失败:', error)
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
      session.requireLogin()
      return
    }

    if (this.data.isLiking) return

    this.setData({ isLiking: true })

    try {
      // store 写入服务端权威值并广播回列表页
      const feed = await feedStore.toggleLike(this.data.feedId)
      this.setData({
        'feedDetail.isLiked': feed.isLiked,
        'feedDetail.likeCount': feed.likeCount
      })
    } catch (error) {
      console.error('点赞失败:', error)
    } finally {
      this.setData({ isLiking: false })
    }
  },

  // 显示评论输入框
  showCommentInput() {
    if (!this.data.isLoggedIn) {
      session.requireLogin()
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
      const author = session.getCurrentUser() || undefined
      const result = await feedStore.addComment(this.data.feedId, { content, author })
      const newComment = {
        ...result.comment,
        createTimeText: relativeTime(result.comment.createTime)
      }

      this.setData({
        comments: [newComment, ...this.data.comments],
        commentText: '',
        showCommentInput: false,
        inputFocus: false,
        // 使用服务端权威评论数，避免用「已加载条数」导致列表页数字不一致
        'feedDetail.commentCount': result.commentCount
      })

      showToast('评论成功')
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
