// pages/detail/detail.js
const feedStore = require('../../utils/feedStore')
const { relativeTime, showToast } = require('../../utils/util')
const { checkLogin, requireLogin } = require('../../utils/auth')

const COMMENT_PAGE_SIZE = 20

Page({
  data: {
    feedId: '',
    feedDetail: null,
    comments: [],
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
      isLoggedIn: checkLogin()
    })

    // 优先使用数据层缓存的动态（从列表页进入时已有数据，可立即展示）
    const cachedFeed = feedStore.getFeed(feedId)
    if (cachedFeed) {
      this.setData({
        feedDetail: {
          ...cachedFeed,
          createTimeText: relativeTime(cachedFeed.createTime)
        }
      })
    }
    // 无论是否命中缓存，都拉取最新详情（缓存仅用于秒开）。
    // 拉取期间用户的点赞/评论不会被旧快照覆盖（数据层保留本地互动状态）
    this.loadFeedDetail()

    // 评论分页器：封装页码、防重复加载
    this.commentPager = feedStore.createCommentPager(feedId, { pageSize: COMMENT_PAGE_SIZE })
    this.loadComments(true)
  },

  onShow() {
    this.setData({
      isLoggedIn: checkLogin()
    })
  },

  // 加载动态详情
  async loadFeedDetail() {
    try {
      const detail = await feedStore.fetchFeedDetail(this.data.feedId)
      if (!detail) return // 会话已失效，结果作废
      this.setData({
        feedDetail: {
          ...detail,
          createTimeText: relativeTime(detail.createTime)
        }
      })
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
      const list = isRefresh
        ? await this.commentPager.refresh()
        : await this.commentPager.loadMore()

      if (list) {
        const comments = list.map(item => ({
          ...item,
          createTimeText: relativeTime(item.createTime)
        }))

        if (isRefresh) {
          this.setData({
            comments,
            hasMoreComments: this.commentPager.hasMore
          })
        } else {
          this.setData({
            comments: [...this.data.comments, ...comments],
            hasMoreComments: this.commentPager.hasMore
          })
        }

        // 评论接口返回的 total 是权威评论总数，统一页面内所有评论数展示
        this.reconcileCommentCount()
      }
    } catch (error) {
      console.error('加载评论失败:', error)
    } finally {
      this.setData({ isLoadingComments: false })
    }
  },

  // 以评论总数权威值校正 feedDetail.commentCount，并写回数据层同步给列表页
  reconcileCommentCount() {
    const total = this.commentPager.total
    if (typeof total !== 'number') return

    feedStore.syncCommentCount(this.data.feedId, total)

    const detail = this.data.feedDetail
    if (detail && total !== detail.commentCount) {
      this.setData({ 'feedDetail.commentCount': total })
    }
  },

  // 加载更多评论
  onReachBottom() {
    if (this.data.hasMoreComments && !this.data.isLoadingComments) {
      this.loadComments()
    }
  },

  // 点赞/取消点赞（数据层返回权威状态，并自动同步给各列表页）
  async handleLike() {
    if (!this.data.isLoggedIn) {
      requireLogin()
      return
    }

    if (this.data.isLiking) return

    const feed = this.data.feedDetail
    if (!feed) return

    this.setData({ isLiking: true })

    try {
      const latest = await feedStore.toggleLike(feed.id, feed.isLiked)
      if (!latest) return // 会话已失效，结果作废
      this.setData({
        'feedDetail.isLiked': latest.isLiked,
        'feedDetail.likeCount': latest.likeCount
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

  // 发送评论（commentCount 为数据层返回的权威评论总数，自动同步给各列表页）
  async sendComment() {
    const content = this.data.commentText.trim()
    if (!content) {
      showToast('请输入评论内容')
      return
    }

    try {
      const result = await feedStore.addComment(this.data.feedId, { content })
      if (!result) return // 会话已失效，结果作废
      const { comment, commentCount } = result
      const newComment = {
        ...comment,
        createTimeText: relativeTime(comment.createTime)
      }

      this.setData({
        comments: [newComment, ...this.data.comments],
        commentText: '',
        showCommentInput: false,
        inputFocus: false,
        'feedDetail.commentCount': commentCount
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
