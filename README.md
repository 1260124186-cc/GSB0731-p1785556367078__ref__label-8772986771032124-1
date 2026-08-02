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
│   ├── request.js            # 网络请求封装（wx.request）
│   ├── auth.js               # 微信登录底层能力（wx.login / getUserProfile / mockLogin）
│   ├── api.js                # 真实后端接口封装（纯路径+方法，无模拟数据）
│   ├── mock/
│   │   └── mockBackend.js    # 模拟后端：内存数据 + 权威读写，接真实后端后可删
│   ├── feedService.js        # 数据访问层：USE_MOCK 开关切换 mock / 真实接口
│   ├── feedStore.js          # 动态单一数据源：规范化实体 + 订阅通知 + 动作
│   ├── sessionStore.js       # 登录会话层：登录校验 + 退出清理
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

采用「单一数据源 + 订阅通知」，替代旧的多页面 Storage 标记互相打补丁：

- 所有动态按 `id` 规范化保存在 `utils/feedStore.js` 的 `entities` 中，是全 App 唯一权威状态。
- 列表页、详情页、我的动态、个人中心都从同一份数据源读取；点赞、评论、发布都经由 store 的 action 写入并回传服务端权威值。
- 写操作后 store 通过 `subscribe/emit` 广播变更，各页面就地刷新自己的视图：
  - 发布成功 → 列表页刷新（新动态置顶）
  - 详情页点赞/评论 → 返回列表、我的动态即时同步，点赞数与评论数保持一致
- 评论数量以服务端返回的权威 `commentCount` 为准，不再使用「已加载评论条数」。
- 退出登录时 `sessionStore.logout()` 联动清理用户产生的数据。

### 切换真实后端

1. 修改 `utils/request.js` 中的 `BASE_URL` 与 `app.js` 中的 `baseUrl` 为实际后端地址。
2. 将 `utils/feedService.js` 中的 `USE_MOCK` 改为 `false`（动态数据切真实接口）。
3. 将 `utils/sessionStore.js` 中的 `USE_MOCK` 改为 `false`（登录切真实微信登录换 token）。两个开关相互独立，可组合使用。
4. 页面与 store 代码无需改动，`utils/mock/mockBackend.js` 可整体删除。

> 会话失效（HTTP 401）由 `utils/request.js` 统一转交 `sessionStore.handleUnauthorized()`，
> 与主动退出登录走同一套清理逻辑：清登录态 + 广播清理用户动态数据 + 跳转登录页。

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
3. 将 `utils/feedService.js` 中的 `USE_MOCK` 改为 `false`

### 数据分层说明

页面不直接依赖模拟数据，而是通过下面的分层访问：

| 模块 | 职责 |
|------|------|
| `utils/mock/mockBackend.js` | 模拟后端，内存维护动态/评论/点赞的权威状态 |
| `utils/api.js` | 真实后端接口封装（纯路径 + 方法） |
| `utils/feedService.js` | 数据访问层，`USE_MOCK` 决定走 mock 还是真实接口，统一拆包 |
| `utils/feedStore.js` | 单一数据源，规范化实体 + 订阅通知 + 业务动作 |
| `utils/sessionStore.js` | 登录会话层，登录校验与退出清理 |

**数据一致性保障：**
- 同一条动态在全 App 只有一份实体（按 `id` 规范化），列表/详情/我的动态共享。
- 点赞、评论数以模拟后端返回的权威值为准，不再多处各自累加。

接入真实后端时，只需把 `USE_MOCK` 关掉并补齐 `api.js` 中对应接口，页面无需改动。
