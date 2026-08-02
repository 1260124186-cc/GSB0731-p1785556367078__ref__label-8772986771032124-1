// components/loading/loading.js
Component({
  properties: {
    // 是否显示
    show: {
      type: Boolean,
      value: false
    },
    // 加载文字
    text: {
      type: String,
      value: '加载中...'
    },
    // 类型：spinner | dots
    type: {
      type: String,
      value: 'spinner'
    },
    // 是否全屏
    fullscreen: {
      type: Boolean,
      value: false
    }
  },

  data: {},

  methods: {}
})
