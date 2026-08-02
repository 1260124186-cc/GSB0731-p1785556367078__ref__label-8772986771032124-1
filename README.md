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
│   ├── api.js                # 真实后端接口定义
│   ├── feed-store.js         # 中央数据存储（缓存/分页/订阅/状态同步）
│   ├── data-source.js        # 数据源适配器（模拟/真实接口切换）
│   ├── mock-data.js          # 模拟后端数据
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

- 统一使用中央数据存储 `utils/feed-store.js` 管理动态、评论、分页与筛选状态
- 发布动态后列表自动标记为待刷新，返回列表页时自动拉取最新数据
- 详情页点赞/评论通过订阅/发布即时同步到列表页与我的动态页，无需 Storage 标志位
- 动态列表、我的动态、详情页三端共享同一份归一化数据（`feedsById`），点赞数与评论数始终一致
- 退出登录时调用 `feedStore.reset()` 清理全部用户数据与模拟状态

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
2. 将 `utils/data-source.js` 中的 `USE_MOCK` 置为 `false`，即切换到真实接口
3. 真实接口统一定义在 `utils/api.js` 中

### 数据层架构

数据访问采用「数据源适配器 + 中央 Store」的分层结构，页面不直接调用接口：

| 文件 | 职责 |
|------|------|
| `utils/feed-store.js` | 中央数据存储：动态/评论的归一化缓存、分页、运动类型筛选、发布/点赞/评论 mutation、订阅通知 |
| `utils/data-source.js` | 数据源适配器，通过 `USE_MOCK` 开关在模拟后端与真实接口间切换 |
| `utils/mock-data.js` | 自包含的模拟后端，维护会话内的发布动态、评论、点赞状态并模拟网络延迟 |
| `utils/api.js` | 真实后端 HTTP 接口定义（对接后端时使用） |

**页面使用方式：**

```javascript
const feedStore = require('../../utils/feed-store')

// 加载列表（自动处理分页与去重）
await feedStore.loadFeedList({ refresh: true, sportType: 0 })
this.setData({ feedList: feedStore.getFeedListView() })

// 监听其他页面的数据变更（详情页点赞/评论后自动同步）
this._unsubscribe = feedStore.subscribe((type, payload) => { ... })

// 点赞/评论（自动更新缓存并通知所有订阅页面）
await feedStore.toggleLike(feedId)
await feedStore.addComment(feedId, content)
```

**状态同步机制：**
- 所有动态按 `id` 归一化存储在 `feedsById` 中，是唯一数据源
- 列表页/我的动态/详情页均从 store 读取，mutation 后通过事件通知各页面
- 不再使用 Storage 标志位（`needRefreshFeed`、`feedDetailChanged` 等）进行跨页通信
- 退出登录时 `feedStore.reset()` 同时清空 store 与模拟后端状态
