import { getDbMode, getDbStatus } from '../config/db.js'
import * as store from './storeService.js'
import { SOCKET_EVENTS } from '../sockets/events.js'

const activeSocketsMap = new Map()
let ioRef = null

export function setIo(io) {
  ioRef = io
}

export function getIo() {
  return ioRef
}

export function emitSocket(eventName, payload) {
  if (ioRef) {
    ioRef.emit(eventName, payload)
  }
}

export function getPresencePayload() {
  const activeSockets = Array.from(activeSocketsMap.values()).map((entry) => ({
    socketId: entry.socketId,
    activeApp: entry.activeApp,
    visitorTag: entry.visitorTag,
    connectedAt: entry.connectedAt,
    lastSeenAt: entry.lastSeenAt,
  }))
  return {
    onlineCount: activeSockets.length,
    activeSockets,
    timestamp: new Date().toISOString(),
  }
}

export async function logSystemEvent({ type = 'SYSTEM', source = 'system', message, metadata = {} }) {
  try {
    const event = await store.createSystemEvent({
      type,
      source,
      message,
      metadata,
    })
    emitSocket(SOCKET_EVENTS.SYSTEM_EVENT, { event })
    return event
  } catch (err) {
    console.warn(`[telemetry] Failed to log event ${type}:`, err?.message || err)
    return null
  }
}

export async function registerSocket(socket, meta = {}) {
  const now = new Date().toISOString()
  const visitorNum = activeSocketsMap.size + 1
  const entry = {
    socketId: socket.id,
    activeApp: meta.activeApp || 'desktop',
    visitorTag: meta.visitorTag || `Guest#${socket.id.slice(0, 4)}`,
    connectedAt: now,
    lastSeenAt: now,
  }
  activeSocketsMap.set(socket.id, entry)
  const presence = getPresencePayload()
  emitSocket(SOCKET_EVENTS.OS_PRESENCE, presence)

  await logSystemEvent({
    type: 'VISITOR_JOIN',
    source: 'socket.io',
    message: `Visitor ${entry.visitorTag} connected (${presence.onlineCount} online)`,
    metadata: { socketId: socket.id, onlineCount: presence.onlineCount || visitorNum },
  })

  return presence
}

export function heartbeatSocket(socketId, { activeApp } = {}) {
  const entry = activeSocketsMap.get(socketId)
  if (!entry) return null
  const appChanged = Boolean(activeApp && activeApp !== entry.activeApp)
  entry.lastSeenAt = new Date().toISOString()
  if (activeApp) {
    entry.activeApp = String(activeApp).slice(0, 40)
  }
  const presence = getPresencePayload()
  if (appChanged) {
    emitSocket(SOCKET_EVENTS.OS_PRESENCE, presence)
  }
  return presence
}

export async function unregisterSocket(socketId) {
  const entry = activeSocketsMap.get(socketId)
  activeSocketsMap.delete(socketId)
  const presence = getPresencePayload()
  emitSocket(SOCKET_EVENTS.OS_PRESENCE, presence)

  if (entry) {
    await logSystemEvent({
      type: 'VISITOR_LEAVE',
      source: 'socket.io',
      message: `Visitor ${entry.visitorTag} disconnected (${presence.onlineCount} online)`,
      metadata: { socketId, onlineCount: presence.onlineCount },
    })
  }
  return presence
}

export async function getTelemetrySnapshot() {
  const mem = process.memoryUsage()
  const presence = getPresencePayload()
  const [activeVfsNodes, trashedVfsNodes, totalMessages, unreadMessages, totalScores, totalEvents] =
    await Promise.all([
      store.countVfsNodes({ isTrashed: false }),
      store.countVfsNodes({ isTrashed: true }),
      store.countMessages(),
      store.countUnreadMessages(),
      store.countHighScores(),
      store.countSystemEvents(),
    ])

  return {
    dbMode: getDbMode(),
    dbStatus: getDbStatus(),
    onlineCount: presence.onlineCount,
    activeSockets: presence.activeSockets,
    uptimeSeconds: Math.floor(process.uptime()),
    memoryUsage: {
      rss: mem.rss,
      heapUsed: mem.heapUsed,
      heapTotal: mem.heapTotal,
      rssMb: Number((mem.rss / (1024 * 1024)).toFixed(1)),
      heapUsedMb: Number((mem.heapUsed / (1024 * 1024)).toFixed(1)),
    },
    nodeVersion: process.version,
    platform: process.platform,
    counts: {
      vfsNodes: activeVfsNodes + trashedVfsNodes,
      activeVfsNodes,
      trashedVfsNodes,
      messages: totalMessages,
      unreadMessages,
      highScores: totalScores,
      systemEvents: totalEvents,
    },
    timestamp: new Date().toISOString(),
  }
}

export async function broadcastTelemetry() {
  try {
    const snapshot = await getTelemetrySnapshot()
    emitSocket(SOCKET_EVENTS.SYSTEM_TELEMETRY, snapshot)
    return snapshot
  } catch (err) {
    console.warn('[telemetry] Broadcast failed:', err?.message || err)
    return null
  }
}
