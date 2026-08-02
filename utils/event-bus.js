// utils/event-bus.js - 极简发布订阅，用于跨页面状态同步

const listeners = {}

function on(event, handler) {
  if (!listeners[event]) {
    listeners[event] = []
  }
  listeners[event].push(handler)
  return () => off(event, handler)
}

function off(event, handler) {
  if (!listeners[event]) return
  if (!handler) {
    listeners[event] = []
    return
  }
  listeners[event] = listeners[event].filter(fn => fn !== handler)
}

function emit(event, payload) {
  if (!listeners[event]) return
  listeners[event].slice().forEach(handler => {
    try {
      handler(payload)
    } catch (err) {
      console.error(`[event-bus] handler error for "${event}":`, err)
    }
  })
}

module.exports = { on, off, emit }
