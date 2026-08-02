# 运动社区交流小程序

一个基于微信小程序原生开发的运动社区交流平台，让运动爱好者分享运动心得、交流运动经验。

## How to Run

1. **安装微信开发者工具**
   - 下载地址：https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html

2. **导入项目**
   - 打开微信开发者工具
   - 选择"导入项目"
   - 选择项目目录
   - AppID 选择以下任一方式：
     - **推荐**：点击"使用测试号"（无需注册，立即可用）
     - 或填入自己的 AppID（需在 [微信公众平台](https://mp.weixin.qq.com/) 注册小程序获取）

3. **运行项目**
   - 点击"编译"按钮即可预览
   - 项目使用模拟数据，无需配置后端服务即可运行

4. **替换图标**（可选）
   - 替换 `images/` 目录下的 TabBar 图标为实际 PNG 文件

## Services

| 服务 | 说明 | 状态 |
|------|------|------|
| 前端小程序 | 微信小程序原生开发 | ✅ 已完成 |
| 模拟数据服务 | 内置 Mock 数据，支持完整功能测试 | ✅ 已完成 |
| 后端 API | 预留接口封装，可对接真实后端 | ⏳ 待对接 |

**技术栈：**
- 微信小程序原生框架
- WXML + WXSS + JavaScript
- 模块化网络请求封装
- 组件化开发

## 测试账号

本项目使用微信登录，无需单独的测试账号。

**登录方式：**
1. 在登录页面勾选"同意用户协议"
2. 点击"微信一键登录"按钮
3. 授权获取用户信息（或使用默认信息）

**模拟数据说明：**
- 登录后自动生成模拟用户信息
- 动态列表、评论等均为模拟数据
- 所有核心功能可完整走通测试

## 题目内容

写一个关于“运动社区交流小程序”前端代码结构（微信小程序）：页面文件（pages）组件网络请求封装用户登录小程序页面不少于4个：    登录页面动态列表页面动态发布页面动态详情页面个人中心页面（扩展）核心功能要能完整走通

## 项目结构

```
├── app.js                    # 小程序入口文件
├── app.json                  # 小程序全局配置
├── app.wxss                  # 全局样式
├── project.config.json       # 项目配置
├── sitemap.json              # 站点地图配置
│
├── pages/                    # 页面目录
│   ├── login/                # 登录页面
│   │   ├── login.js
│   │   ├── login.wxml
│   │   ├── login.wxss
│   │   └── login.json
│   │
│   ├── feed/                 # 动态列表页面
│   │   ├── feed.js
│   │   ├── feed.wxml
│   │   ├── feed.wxss
│   │   └── feed.json
│   │
│   ├── post/                 # 动态发布页面
│   │   ├── post.js
│   │   ├── post.wxml
│   │   ├── post.wxss
│   │   └── post.json
│   │
│   ├── detail/               # 动态详情页面
│   │   ├── detail.js
│   │   ├── detail.wxml
│   │   ├── detail.wxss
│   │   └── detail.json
│   │
│   ├── profile/              # 个人中心页面
│   │   ├── profile.js
│   │   ├── profile.wxml
│   │   ├── profile.wxss
│   │   └── profile.json
│   │
│   └── myfeeds/              # 我的动态列表页面
│       ├── myfeeds.js
│       ├── myfeeds.wxml
│       ├── myfeeds.wxss
│       └── myfeeds.json
│
├── custom-tab-bar/           # 自定义 TabBar 组件
│   ├── index.js
│   ├── index.wxml
│   ├── index.wxss
│   └── index.json
│
├── components/               # 公共组件
│   ├── feed-item/            # 动态卡片组件
│   │   ├── feed-item.js
│   │   ├── feed-item.wxml
│   │   ├── feed-item.wxss
│   │   └── feed-item.json
│   │
│   └── loading/              # 加载组件
│       ├── loading.js
│       ├── loading.wxml
│       ├── loading.wxss
│       └── loading.json
│
├── utils/                    # 工具模块
│   ├── request.js            # 网络请求封装
│   ├── auth.js               # 用户认证模块
│   ├── api.js                # API 接口声明 + 无状态 mock 适配器
│   ├── feed-store.js         # 动态数据中心（列表/详情/评论/点赞/我的动态/统计）
│   ├── event-bus.js          # 极简发布订阅，store 变更后通知页面
│   └── util.js               # 通用工具函数
│
└── images/                   # 图片资源
    └── default-avatar.png    # 默认头像
```

## 功能特性

### 已实现功能

1. **用户登录**
   - 微信一键登录
   - 用户协议与隐私政策
   - 登录状态管理
   - 退出登录

2. **动态列表**
   - 下拉刷新
   - 上拉加载更多
   - 运动类型筛选（10种运动类型）
   - 点赞功能
   - 图片预览
   - 未登录提示

3. **发布动态**
   - 多图上传（最多9张）
   - 运动类型选择
   - 内容字数限制
   - 发布后自动刷新列表

4. **动态详情**
   - 完整内容展示
   - 评论列表（分页加载）
   - 发表评论（即时显示）
   - 点赞功能
   - 数据同步回列表

5. **个人中心**
   - 用户信息展示
   - 统计数据（动态数、获赞数）
   - 我的动态预览（最近3条）
   - 查看全部我的动态
   - 设置/关于

6. **我的动态**
   - 完整动态列表
   - 下拉刷新
   - 点击查看详情

### 数据同步机制

动态数据统一由 [utils/feed-store.js](utils/feed-store.js) 管理，它是整个小程序动态模块的唯一数据源（Single Source of Truth），页面不直接读写 storage 标志或 api.js 的可变状态。

- **列表、详情、我的动态、个人中心共享同一份 feedMap**：任意页面点赞、评论、发布后，store 会更新内存中的动态对象并通过 [utils/event-bus.js](utils/event-bus.js) 广播事件，已挂载的页面自动刷新，不需要 storage 互相同步。
- **详情页"缓存先展示 + 接口补齐"**：从列表进入详情时先用列表摘要即时渲染，再异步调用详情接口补齐 `location`、完整正文等字段；接口返回后合入 store 并再次广播，本地正在进行的点赞/评论乐观更新不会被服务端旧数据回滚。
- **评论独立分页，总数与已加载解耦**：评论状态分四部分——`total`（服务端权威总评论数，详情接口只更新它，不清空列表）、`loaded`（分页加载到的基础/服务端评论）、`pending`（本地刚发出、请求尚未返回的占位）、`confirmed`（本地已确认成功、但尚未进入无状态 mock 数据源的评论）。`confirmed` 中的评论在下拉刷新、重进详情时会继续注入 mock 评论列表，不会因为 reset 被清空；接真实后端后，当分页结果回流了同一条评论，才会从 `confirmed` 移除，避免重复。
- **发布后列表自动刷新**：发布成功后 store 会让所有运动类型的列表缓存失效，列表页 `onShow` 检测到未初始化状态后自动重新拉取。
- **退出登录清理**：`app.clearLoginInfo()`、`auth.logout()`、401 拦截都会调用 `feedStore.reset()`，清空 feedMap、评论、我的动态和进行中的请求，避免账号间数据串号。

### 切换真实后端

1. 修改 [utils/request.js](utils/request.js) 中的 `BASE_URL` 与 [app.js](app.js) 中的 `globalData.baseUrl`。
2. 在 [utils/feed-store.js](utils/feed-store.js) 顶部把 `USE_MOCK = true` 改为 `false`。
3. 保证后端接口返回结构与 mock 一致：
   - 列表：`{ code: 0, data: { list: Feed[], total, hasMore } }`
   - 详情：`{ code: 0, data: Feed }`
   - 评论：`{ code: 0, data: { list: Comment[], total, hasMore } }`
   - 点赞/取消点赞：`{ code: 0, data: { isLiked: boolean } }`
   - 发布：`{ code: 0, data: Feed }`
4. 页面和组件无需任何改动，所有数据访问都经过 feed-store。

### 网络请求封装

```javascript
// 使用示例
const { get, post } = require('../../utils/request')

// GET 请求
const result = await get('/api/feed/list', { page: 1 })

// POST 请求
const result = await post('/api/feed/publish', { content: '...' })
```

## 开发指南

### 配置后端接口

1. 修改 `utils/request.js` 中的 `BASE_URL` 为实际的后端API地址
2. 修改 `app.js` 中的 `baseUrl`

### 模拟数据说明

项目当前使用模拟数据进行开发测试。mock 适配器位于 [utils/api.js](utils/api.js)，但它们本身是**无状态**的——所有可变状态（点赞数、评论数、用户发布的动态、评论列表等）都由 [utils/feed-store.js](utils/feed-store.js) 统一维护。

| mock 函数（api.js） | 说明 | 由谁调用 |
|------|------|------|
| `mockGetFeedList(params, extraFeeds, feedCache)` | 模拟动态列表（支持运动类型筛选，会读取 store 传入的 feedCache 保留本地点赞/评论变更） | `feedStore.loadFeedList` |
| `mockGetFeedDetail(feedId, cached)` | 模拟动态详情（用户发布的动态返回完整内容，其他动态返回固定详情） | `feedStore.loadFeedDetail` |
| `mockGetComments(feedId, { page, pageSize, total, realComments })` | 模拟评论分页（用户真实评论置顶，其余按 total 生成） | `feedStore.loadComments` |
| `mockPublishFeed(data)` | 模拟发布动态 | `feedStore.publishFeed` |
| `mockToggleLike(feedId, isLiked)` | 模拟点赞/取消点赞 | `feedStore.toggleLike` |
| `mockAddComment(feedId, data, currentUser)` | 模拟发表评论 | `feedStore.addComment` |

**状态管理机制：**
- `feedMap`：按 feedId 索引的动态对象，列表、详情、我的动态共用同一份引用
- `lists[sportType]`：每个运动类型独立的分页状态（ids、page、hasMore、loading）
- `commentMap[feedId]`：每条动态的评论状态，由四部分组成：
  - `total`：服务端权威总评论数，详情接口只更新这个值，不会清空已加载列表
  - `loaded`：分页加载到的基础/服务端评论
  - `pending`：本地刚发出、请求尚未返回的占位评论（带 `clientTempId`）
  - `confirmed`：本地已确认成功、但尚未进入无状态 mock 数据源的评论，刷新/重进时继续注入，真实后端回流后移除
- `myFeedIds`：当前用户发布的动态 ID 列表
- 点赞/评论/发布后通过 `event-bus` 广播，页面订阅后自动 `setData`，不再使用 storage 标志互相同步

接入真实后端时，只需把 `feed-store.js` 顶部的 `USE_MOCK` 改为 `false`（并配置好 `BASE_URL`），store 会自动切换到 `api.js` 中的真实接口声明，页面和组件无需改动。
