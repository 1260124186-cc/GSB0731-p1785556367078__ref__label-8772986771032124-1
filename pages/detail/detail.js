// pages/detail/detail.js
const feedStore = require('../../utils/feed-store')
const { showToast } = require('../../utils/util')
const { checkLogin, requireLogin } = require('../../utils/auth')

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
      feedId: feedId,
      isLoggedIn: checkLogin()
    })

    this._unsubscribe = feedStore.subscribe(this.handleStoreChange.bind(this))

    const cached = feedStore.getFeed(feedId)
    if (cached) {
      this.setData({ feedDetail: cached })
    }

    this.initDetail()
    this.loadComments(true)
  },

  onUnload() {
    if (this._unsubscribe) {
      this._unsubscribe()
      this._unsubscribe = null
    }
  },

  onShow() {
    this.setData({
      isLoggedIn: checkLogin()
    })
  },

  handleStoreChange(type, payload) {
    if (type === feedStore.EVENTS.FEED_UPDATED && payload.id === this.data.feedId) {
      const fresh = feedStore.getFeed(this.data.feedId)
      if (fresh) {
        this.setData({ feedDetail: fresh })
      }
    } else if (type === feedStore.EVENTS.COMMENTS_CHANGED && payload.feedId === this.data.feedId) {
      const state = feedStore.getCommentsState(this.data.feedId)
      this.setData({
        comments: feedStore.getCommentsView(this.data.feedId),
        commentPage: state.page,
        hasMoreComments: state.hasMore
      })
    } else if (type === feedStore.EVENTS.RESET) {
      wx.navigateBack({ delta: 1 })
    }
  },

  async initDetail() {
    const feed = await feedStore.loadFeedDetail(this.data.feedId)
    if (feed) {
      this.setData({ feedDetail: feed })
    } else {
      showToast('动态不存在')
    }
  },

  async loadComments(refresh) {
    if (this.data.isLoadingComments) return
    if (!refresh && !this.data.hasMoreComments) return

    this.setData({ isLoadingComments: true })

    try {
      await feedStore.loadComments(this.data.feedId, { refresh: refresh })
      const state = feedStore.getCommentsState(this.data.feedId)
      this.setData({
        comments: feedStore.getCommentsView(this.data.feedId),
        commentPage: state.page,
        hasMoreComments: state.hasMore
      })
    } catch (error) {
      console.error('加载评论失败:', error)
    } finally {
      this.setData({ isLoadingComments: false })
    }
  },

  onReachBottom() {
    if (this.data.hasMoreComments && !this.data.isLoadingComments) {
      this.loadComments(false)
    }
  },

  async handleLike() {
    if (!this.data.isLoggedIn) {
      requireLogin()
      return
    }

    if (this.data.isLiking) return

    this.setData({ isLiking: true })

    try {
      await feedStore.toggleLike(this.data.feedId)
    } catch (error) {
      console.error('点赞失败:', error)
    } finally {
      this.setData({ isLiking: false })
    }
  },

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

  hideCommentInput() {
    this.setData({
      showCommentInput: false,
      inputFocus: false
    })
  },

  onCommentInput(e) {
    this.setData({
      commentText: e.detail.value
    })
  },

  async sendComment() {
    const content = this.data.commentText.trim()
    if (!content) {
      showToast('请输入评论内容')
      return
    }

    try {
      await feedStore.addComment(this.data.feedId, content)
      this.setData({
        commentText: '',
        showCommentInput: false,
        inputFocus: false
      })
      showToast('评论成功')
    } catch (error) {
      console.error('评论失败:', error)
      showToast('评论失败')
    }
  },

  previewImage(e) {
    const { urls, current } = e.currentTarget.dataset
    wx.previewImage({
      urls,
      current
    })
  }
})
