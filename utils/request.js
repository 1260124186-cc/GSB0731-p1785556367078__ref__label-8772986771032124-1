// utils/request.js - 网络请求封装

// 请求基础配置
const BASE_URL = 'https://api.example.com' // 替换为实际的API地址
const TIMEOUT = 10000

function getAppSafe() {
  try {
    return getApp()
  } catch (e) {
    return null
  }
}

/**
 * 封装的请求方法
 * @param {Object} options 请求配置
 * @param {string} options.url 请求路径
 * @param {string} options.method 请求方法
 * @param {Object} options.data 请求数据
 * @param {boolean} options.needAuth 是否需要认证
 * @param {boolean} options.showLoading 是否显示loading
 * @param {string} options.loadingText loading文字
 */
function request(options) {
  const {
    url,
    method = 'GET',
    data = {},
    needAuth = true,
    showLoading = true,
    loadingText = '加载中...'
  } = options

  return new Promise((resolve, reject) => {
    // 显示loading
    if (showLoading) {
      wx.showLoading({
        title: loadingText,
        mask: true
      })
    }

    // 构建请求头
    const header = {
      'Content-Type': 'application/json'
    }

    // 添加认证token
    if (needAuth) {
      const app = getAppSafe()
      if (app && app.globalData && app.globalData.token) {
        header['Authorization'] = `Bearer ${app.globalData.token}`
      }
    }

    wx.request({
      url: BASE_URL + url,
      method: method,
      data: data,
      header: header,
      timeout: TIMEOUT,
      success: (res) => {
        if (showLoading) {
          wx.hideLoading()
        }

        // 根据状态码处理响应
        if (res.statusCode === 200) {
          // 业务逻辑处理
          if (res.data.code === 0 || res.data.code === 200) {
            resolve(res.data)
          } else if (res.data.code === 401) {
            // token过期，需要重新登录
            handleUnauthorized()
            reject(res.data)
          } else {
            // 其他业务错误
            wx.showToast({
              title: res.data.message || '请求失败',
              icon: 'none'
            })
            reject(res.data)
          }
        } else if (res.statusCode === 401) {
          // 未授权
          handleUnauthorized()
          reject(res.data)
        } else {
          // HTTP错误
          wx.showToast({
            title: `请求错误: ${res.statusCode}`,
            icon: 'none'
          })
          reject(res.data)
        }
      },
      fail: (err) => {
        if (showLoading) {
          wx.hideLoading()
        }
        
        wx.showToast({
          title: '网络错误，请稍后重试',
          icon: 'none'
        })
        reject(err)
      }
    })
  })
}

// 处理未授权情况
function handleUnauthorized() {
  const app = getAppSafe()
  if (app && typeof app.clearLoginInfo === 'function') {
    app.clearLoginInfo()
  } else {
    wx.removeStorageSync('token')
    wx.removeStorageSync('userInfo')
  }
  // 同步重置动态数据中心，避免残留上一个用户的数据
  try {
    require('./feed-store').reset()
  } catch (e) {}
  wx.showToast({
    title: '登录已过期，请重新登录',
    icon: 'none'
  })
  setTimeout(() => {
    wx.navigateTo({
      url: '/pages/login/login'
    })
  }, 1500)
}

// GET请求
function get(url, data = {}, options = {}) {
  return request({
    url,
    method: 'GET',
    data,
    ...options
  })
}

// POST请求
function post(url, data = {}, options = {}) {
  return request({
    url,
    method: 'POST',
    data,
    ...options
  })
}

// PUT请求
function put(url, data = {}, options = {}) {
  return request({
    url,
    method: 'PUT',
    data,
    ...options
  })
}

// DELETE请求
function del(url, data = {}, options = {}) {
  return request({
    url,
    method: 'DELETE',
    data,
    ...options
  })
}

// 文件上传
function upload(url, filePath, formData = {}) {
  return new Promise((resolve, reject) => {
    wx.showLoading({
      title: '上传中...',
      mask: true
    })

    const header = {}
    const app = getAppSafe()
    if (app && app.globalData && app.globalData.token) {
      header['Authorization'] = `Bearer ${app.globalData.token}`
    }

    wx.uploadFile({
      url: BASE_URL + url,
      filePath: filePath,
      name: 'file',
      formData: formData,
      header: header,
      success: (res) => {
        wx.hideLoading()
        try {
          const data = JSON.parse(res.data)
          if (data.code === 0 || data.code === 200) {
            resolve(data)
          } else {
            wx.showToast({
              title: data.message || '上传失败',
              icon: 'none'
            })
            reject(data)
          }
        } catch (e) {
          reject(e)
        }
      },
      fail: (err) => {
        wx.hideLoading()
        wx.showToast({
          title: '上传失败',
          icon: 'none'
        })
        reject(err)
      }
    })
  })
}

module.exports = {
  request,
  get,
  post,
  put,
  del,
  upload,
  BASE_URL
}
