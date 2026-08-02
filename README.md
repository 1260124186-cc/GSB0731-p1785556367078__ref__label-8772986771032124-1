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
│   ├── api.js                # API接口封装（含模拟数据）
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

- 发布动态后自动刷新所有列表
- 详情页点赞/评论后同步回列表
- 运动动态列表、我的动态列表、详情页三端数据统一
- 使用 Storage 进行跨页面数据传递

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

项目当前使用模拟数据进行开发测试，相关函数在 `utils/api.js` 中：

| 函数 | 说明 |
|------|------|
| `mockGetFeedList()` | 模拟获取动态列表（支持运动类型筛选） |
| `mockGetFeedDetail()` | 模拟获取动态详情 |
| `mockGetComments()` | 模拟获取评论列表（支持分页） |
| `mockPublishFeed()` | 模拟发布动态 |
| `mockToggleLike()` | 模拟点赞/取消点赞 |
| `mockAddComment()` | 模拟发表评论 |
| `getUserPublishedFeeds()` | 获取用户发布的动态列表 |
| `updateUserPublishedFeed()` | 更新用户发布的动态数据 |

**数据缓存机制：**
- 用户发布的动态存储在 `userPublishedFeeds` 数组中
- 模拟数据动态的状态缓存在 `mockFeedsCache` 中
- 确保列表和详情页数据一致性

接入真实后端时，只需将调用改为对应的真实API即可。
