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
│   ├── feedStore.js          # 动态数据访问与状态管理层（页面统一入口）
│   ├── api.js                # 真实后端 API 接口封装
│   ├── mockApi.js            # 模拟数据服务（接口签名与真实接口一致）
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

- 所有页面经由 `utils/feedStore.js` 数据层读写动态数据，单一数据源
- 数据层以 feedId 维护动态权威状态（点赞数、评论数、点赞状态），列表、详情、我的动态、个人中心共享
- 通过版本号通知变更：`listVersion`（发布/清空）触发列表整体刷新，`dataVersion`（点赞/评论）触发列表项就地同步
- 会话代次：退出登录/切换账号后，所有在途请求结果一律作废，不写回缓存
- 我的动态/个人中心：读取合并并发请求并校验列表版本，旧响应不能覆盖发布、点赞评论后的缓存快照
- 发布动态后各列表自动刷新，详情页点赞/评论后返回列表即为最新数据
- 点赞、评论数为后端（当前为模拟服务）返回的权威值，三端保持一致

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
3. 将 `utils/feedStore.js` 中的 `USE_MOCK` 置为 `false`，页面代码无需改动

### 数据层说明

动态数据的获取与状态更新统一由 `utils/feedStore.js` 提供：

| 方法 | 说明 |
|------|------|
| `createFeedPager({ sportType, pageSize })` | 创建动态列表分页器（页码管理、防重复加载、切换筛选时重建即重置页码） |
| `createCommentPager(feedId, { pageSize })` | 创建评论分页器 |
| `fetchFeedDetail(feedId)` | 获取动态详情 |
| `fetchUserFeeds()` | 获取当前用户发布的动态列表 |
| `fetchUserStats()` | 获取用户动态统计（动态数、获赞数） |
| `publishFeed(data)` | 发布动态 |
| `toggleLike(feedId, isLiked)` | 点赞/取消点赞，返回权威最新状态 |
| `addComment(feedId, { content })` | 发表评论，返回新评论与权威评论总数 |
| `getFeed(feedId)` | 同步读取缓存中的动态（详情页秒开用） |
| `getListVersion() / getDataVersion()` | 数据变更版本号，页面据此决定刷新或同步 |
| `beginSession()` | 开启新会话（登录/切换账号），旧会话在途请求结果全部作废 |
| `clearAll()` | 清空全部动态数据并递增会话代次（退出登录/令牌过期时调用） |

**模拟数据说明：**
- 模拟服务在 `utils/mockApi.js`，接口签名与 `utils/api.js` 真实接口一致
- 模拟数据库集中维护基础动态、用户发布的动态、评论与点赞状态
- 点赞、评论会真正写入模拟数据库，各页面读取结果一致
- 接入真实后端时只需将 `USE_MOCK` 置为 `false` 并确认接口路径
