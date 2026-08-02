// utils/util.js - 通用工具函数

/**
 * 格式化时间
 * @param {Date|string|number} date 日期对象或时间戳
 * @param {string} format 格式化模板
 */
function formatTime(date, format = 'YYYY-MM-DD HH:mm:ss') {
  if (!date) return ''
  
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''
  
  const year = d.getFullYear()
  const month = d.getMonth() + 1
  const day = d.getDate()
  const hour = d.getHours()
  const minute = d.getMinutes()
  const second = d.getSeconds()
  
  const formatMap = {
    'YYYY': year,
    'MM': padZero(month),
    'DD': padZero(day),
    'HH': padZero(hour),
    'mm': padZero(minute),
    'ss': padZero(second),
    'M': month,
    'D': day,
    'H': hour
  }
  
  let result = format
  Object.keys(formatMap).forEach(key => {
    result = result.replace(key, formatMap[key])
  })
  
  return result
}

/**
 * 相对时间（几分钟前、几小时前等）
 */
function relativeTime(date) {
  if (!date) return ''
  
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''
  
  const now = Date.now()
  const diff = now - d.getTime()
  
  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour
  const week = 7 * day
  const month = 30 * day
  const year = 365 * day
  
  if (diff < minute) {
    return '刚刚'
  } else if (diff < hour) {
    return Math.floor(diff / minute) + '分钟前'
  } else if (diff < day) {
    return Math.floor(diff / hour) + '小时前'
  } else if (diff < week) {
    return Math.floor(diff / day) + '天前'
  } else if (diff < month) {
    return Math.floor(diff / week) + '周前'
  } else if (diff < year) {
    return Math.floor(diff / month) + '个月前'
  } else {
    return Math.floor(diff / year) + '年前'
  }
}

/**
 * 数字补零
 */
function padZero(num) {
  return num < 10 ? '0' + num : String(num)
}

/**
 * 格式化数字（超过1万显示为x.x万）
 */
function formatNumber(num) {
  if (!num || num < 0) return '0'
  
  if (num >= 10000) {
    return (num / 10000).toFixed(1) + '万'
  }
  return String(num)
}

/**
 * 防抖函数
 */
function debounce(fn, delay = 300) {
  let timer = null
  return function(...args) {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      fn.apply(this, args)
    }, delay)
  }
}

/**
 * 节流函数
 */
function throttle(fn, interval = 300) {
  let lastTime = 0
  return function(...args) {
    const now = Date.now()
    if (now - lastTime >= interval) {
      lastTime = now
      fn.apply(this, args)
    }
  }
}

/**
 * 生成唯一ID
 */
function generateId() {
  return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
}

/**
 * 深拷贝
 */
function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') return obj
  
  if (obj instanceof Date) return new Date(obj)
  if (obj instanceof Array) return obj.map(item => deepClone(item))
  
  const cloned = {}
  Object.keys(obj).forEach(key => {
    cloned[key] = deepClone(obj[key])
  })
  return cloned
}

/**
 * 显示toast提示
 */
function showToast(title, icon = 'none', duration = 2000) {
  wx.showToast({
    title,
    icon,
    duration
  })
}

/**
 * 显示确认弹窗
 */
function showConfirm(content, title = '提示') {
  return new Promise((resolve) => {
    wx.showModal({
      title,
      content,
      success: (res) => {
        resolve(res.confirm)
      }
    })
  })
}

/**
 * 复制文本到剪贴板
 */
function copyText(text) {
  wx.setClipboardData({
    data: text,
    success: () => {
      showToast('已复制到剪贴板')
    }
  })
}

/**
 * 预览图片
 */
function previewImage(urls, current = 0) {
  wx.previewImage({
    urls: urls,
    current: urls[current] || urls[0]
  })
}

/**
 * 选择图片
 */
function chooseImage(count = 9) {
  return new Promise((resolve, reject) => {
    wx.chooseMedia({
      count: count,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFiles = res.tempFiles.map(item => item.tempFilePath)
        resolve(tempFiles)
      },
      fail: (err) => {
        reject(err)
      }
    })
  })
}

/**
 * 获取系统信息
 */
function getSystemInfo() {
  return wx.getSystemInfoSync()
}

/**
 * 运动类型列表
 */
const sportTypes = [
  { id: 1, name: '跑步', icon: '🏃' },
  { id: 2, name: '健身', icon: '💪' },
  { id: 3, name: '游泳', icon: '🏊' },
  { id: 4, name: '篮球', icon: '🏀' },
  { id: 5, name: '足球', icon: '⚽' },
  { id: 6, name: '羽毛球', icon: '🏸' },
  { id: 7, name: '瑜伽', icon: '🧘' },
  { id: 8, name: '骑行', icon: '🚴' },
  { id: 9, name: '登山', icon: '🧗' },
  { id: 10, name: '其他', icon: '🎯' }
]

module.exports = {
  formatTime,
  relativeTime,
  padZero,
  formatNumber,
  debounce,
  throttle,
  generateId,
  deepClone,
  showToast,
  showConfirm,
  copyText,
  previewImage,
  chooseImage,
  getSystemInfo,
  sportTypes
}
