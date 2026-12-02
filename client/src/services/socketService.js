// Socket.IO singleton client + canonical event subscriptions
import { io } from 'socket.io-client'

export const SOCKET_EVENTS = {
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  CONNECT_ERROR: 'connect_error',
  OS_PRESENCE: 'os:presence',
  PRESENCE: 'os:presence',
  OS_HEARTBEAT: 'os:heartbeat',
  HEARTBEAT: 'os:heartbeat',
  SYSTEM_TELEMETRY: 'system:telemetry',
  TELEMETRY: 'system:telemetry',
  SYSTEM_EVENT: 'system:event',
  VFS_CREATED: 'vfs:created',
  VFS_UPDATED: 'vfs:updated',
  VFS_DELETED: 'vfs:deleted',
  VFS_RESTORED: 'vfs:restored',
  VFS_TREE_SYNC: 'vfs:tree_sync',
  MESSAGE_NEW: 'message:new',
  MESSAGE_READ: 'message:read',
  MESSAGE_DELETED: 'message:deleted',
  SETTINGS_UPDATED: 'settings:updated',
  SCORE_NEW: 'score:new',
}

let socketInstance = null
let connectionState = 'disconnected' // 'disconnected' | 'connecting' | 'connected'
const statusListeners = new Set()

function notifyStatus(nextState) {
  connectionState = nextState
  statusListeners.forEach((cb) => {
    try {
      cb(nextState)
    } catch {
      // ignore listener errors
    }
  })
}

export function getSocket() {
  return socketInstance
}

export function getSocketStatus() {
  return connectionState
}

export function isSocketConnected() {
  return Boolean(socketInstance?.connected)
}

export function onSocketStatusChange(cb) {
  statusListeners.add(cb)
  cb(connectionState)
  return () => statusListeners.delete(cb)
}

export function connectSocket() {
  if (typeof window === 'undefined') return null
  if (socketInstance) {
    if (!socketInstance.connected) {
      notifyStatus('connecting')
      socketInstance.connect()
    }
    return socketInstance
  }

  notifyStatus('connecting')
  socketInstance = io({
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 8000,
    autoConnect: true,
  })

  socketInstance.on('connect', () => {
    notifyStatus('connected')
  })

  socketInstance.on('disconnect', () => {
    notifyStatus('disconnected')
  })

  socketInstance.on('connect_error', () => {
    notifyStatus('disconnected')
  })

  socketInstance.io.on('reconnect_attempt', () => {
    notifyStatus('connecting')
  })

  return socketInstance
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect()
    notifyStatus('disconnected')
  }
}

export function onSocketEvent(eventName, handler) {
  const socket = connectSocket()
  if (!socket || typeof handler !== 'function') return () => {}
  socket.on(eventName, handler)
  return () => {
    socket.off(eventName, handler)
  }
}

export function emitSocketEvent(eventName, payload) {
  const socket = connectSocket()
  if (socket && socket.connected) {
    socket.emit(eventName, payload)
    return true
  }
  return false
}

export function sendHeartbeat(activeApp = null) {
  return emitSocketEvent(SOCKET_EVENTS.OS_HEARTBEAT, {
    activeApp,
    timestamp: Date.now(),
  })
}

export const socketService = {
  events: SOCKET_EVENTS,
  getSocket,
  getStatus: getSocketStatus,
  isConnected: isSocketConnected,
  onStatusChange: onSocketStatusChange,
  connect: connectSocket,
  disconnect: disconnectSocket,
  on: onSocketEvent,
  emit: emitSocketEvent,
  sendHeartbeat,
}

export default socketService
