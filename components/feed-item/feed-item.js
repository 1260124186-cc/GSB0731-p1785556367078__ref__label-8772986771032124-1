// components/feed-item/feed-item.js
const { relativeTime } = require('../../utils/util')

Component({
  properties: {
    // 动态数据
    feed: {
      type: Object,
      value: {}
    },
    // 索引
    index: {
      type: Number,
      value: 0
    }
  },

  data: {
    createTimeText: ''
  },

  observers: {
    'feed.createTime': function(createTime) {
      if (createTime) {
        this.setData({
          createTimeText: relativeTime(createTime)
        })
      }
    }
  },

  methods: {
    // 点击卡片
    onTapCard() {
      this.triggerEvent('tap', { feed: this.properties.feed })
    },

    // 点赞
    onTapLike() {
      this.triggerEvent('like', { 
        feed: this.properties.feed,
        index: this.properties.index
      })
    },

    // 评论
    onTapComment() {
      this.triggerEvent('comment', { feed: this.properties.feed })
    },

    // 分享
    onTapShare() {
      this.triggerEvent('share', { feed: this.properties.feed })
    },

    // 预览图片
    onPreviewImage(e) {
      const { urls, current } = e.currentTarget.dataset
      wx.previewImage({
        urls,
        current
      })
    }
  }
})
