Component({
  data: {
    selected: 0,
    color: "#999999",
    selectedColor: "#07c160",
    list: [
      {
        pagePath: "/pages/feed/feed",
        icon: "📋",
        selectedIcon: "📋",
        text: "动态"
      },
      {
        pagePath: "/pages/post/post",
        icon: "➕",
        selectedIcon: "➕",
        text: "发布"
      },
      {
        pagePath: "/pages/profile/profile",
        icon: "👤",
        selectedIcon: "👤",
        text: "我的"
      }
    ]
  },

  methods: {
    switchTab(e) {
      const data = e.currentTarget.dataset
      const url = data.path
      wx.switchTab({ url })
    }
  }
})
