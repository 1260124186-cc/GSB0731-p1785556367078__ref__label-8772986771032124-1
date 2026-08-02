// pages/detail/detail.js
// 统一链路：
//   有列表缓存 → 缓存先渲染 + 详情接口补齐 + 评论并行首刷
//   无缓存     → 详情接口先返回（拿到权威 commentCount）→ 再首刷评论
// 评论状态由 feed-store 维护：total 是服务端权威总数，loaded 是已加载分页，
// pending 是本地刚发、等服务端回流的占位，三者互不干扰。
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
    isDetailLoading: false,
    isDetailError: false,
    isLiking: false,
    isLoggedIn: false,
    commentTotal: 0,

    commentText: '',
    showCommentInput: false,
    inputFocus: false
  },

  _unsubscribeDetail: null,
  _detailRequested: false,

  onLoad(options) {
    const feedId = options.id
    if (!feedId) {
      showToast('动态不存在')
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }

    this.setData({
      feedId,
      isLoggedIn: checkLogin()
    })

    this._unsubscribeDetail = feedStore.onDetailChanged((payload) => {
      if (!payload || payload.id !== feedId) return
      this.syncFromStore()
    })

    const cached = feedStore.getFeed(feedId)
    if (cached) {
      this.syncFromStore()
      this.requestDetail()
      this.loadComments(true)
    } else {
      this.setData({ isDetailLoading: true })
      this.requestDetailAndComments()
    }
  },

  onShow() {
    this.setData({ isLoggedIn: checkLogin() })
    this.syncFromStore()
  },

  onUnload() {
    if (this._unsubscribeDetail) {
      this._unsubscribeDetail()
      this._unsubscribeDetail = null
    }
  },

  onPullDownRefresh() {
    const { feedId } = this.data
    Promise.all([
      feedStore.loadFeedDetail(feedId, { force: true }),
      this.loadComments(true)
    ]).catch(() => {}).then(() => {
      wx.stopPullDownRefresh()
    })
  },

  requestDetail() {
    if (this._detailRequested) return
    this._detailRequested = true
    const { feedId } = this.data
    this.setData({ isDetailLoading: true, isDetailError: false })

    feedStore.loadFeedDetail(feedId)
      .then((feed) => {
        if (!feed) {
          this.setData({ isDetailError: true })
          showToast('动态不存在')
          return
        }
        this.syncFromStore()
      })
      .catch((err) => {
        console.error('加载详情失败:', err)
        if (!feedStore.getFeed(feedId)) {
          this.setData({ isDetailError: true })
          showToast('加载失败，请下拉重试')
        }
      })
      .then(() => {
        this.setData({ isDetailLoading: false })
      })
  },

  requestDetailAndComments() {
    if (this._detailRequested) return
    this._detailRequested = true
    const { feedId } = this.data

    feedStore.loadFeedDetail(feedId)
      .then((feed) => {
        if (!feed) {
          this.setData({ isDetailError: true, isDetailLoading: false })
          showToast('动态不存在')
          return
        }
        this.syncFromStore()
        this.setData({ isDetailLoading: false })
        return this.loadComments(true)
      })
      .catch((err) => {
        console.error('加载详情失败:', err)
        this.setData({ isDetailLoading: false })
        if (!feedStore.getFeed(feedId)) {
          this.setData({ isDetailError: true })
          showToast('加载失败，请下拉重试')
        }
      })
  },

  loadComments(reset) {
    const { feedId } = this.data
    this.setData({ isLoadingComments: true })
    return feedStore.loadComments(feedId, { reset: !!reset })
      .then(() => {
        this.syncFromStore()
      })
      .catch((err) => {
        console.error('加载评论失败:', err)
      })
      .then(() => {
        this.setData({ isLoadingComments: false })
      })
  },

  syncFromStore() {
    const { feedId } = this.data
    if (!feedId) return
    const feed = feedStore.getFeed(feedId)
    const commentSnap = feedStore.getCommentsSnapshot(feedId)
    if (!feed) return
    this.setData({
      feedDetail: feed,
      comments: commentSnap.list,
      commentPage: commentSnap.page,
      hasMoreComments: commentSnap.hasMore,
      isLoadingComments: commentSnap.isLoading,
      commentTotal: commentSnap.total
    })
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
    this.setData({ showCommentInput: true, inputFocus: true })
  },

  hideCommentInput() {
    this.setData({ showCommentInput: false, inputFocus: false })
  },

  onCommentInput(e) {
    this.setData({ commentText: e.detail.value })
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
      showToast('评论成功', 'success')
    } catch (error) {
      console.error('评论失败:', error)
      showToast('评论失败')
    }
  },

  previewImage(e) {
    const { urls, current } = e.currentTarget.dataset
    wx.previewImage({ urls, current })
  }
})
