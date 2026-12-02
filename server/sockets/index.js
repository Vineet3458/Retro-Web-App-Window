import { Server as SocketIOServer } from 'socket.io'
import env from '../config/env.js'
import {
  setIo,
  registerSocket,
  heartbeatSocket,
  unregisterSocket,
  getTelemetrySnapshot,
  broadcastTelemetry,
} from '../services/telemetryService.js'
import { SOCKET_EVENTS } from './events.js'

let telemetryInterval = null
let ioServer = null

export function initSocketServer(httpServer) {
  ioServer = new SocketIOServer(httpServer, {
    cors: {
      origin: env.allowedOrigins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      credentials: true,
    },
  })

  setIo(ioServer)

  ioServer.on('connection', async (socket) => {
    await registerSocket(socket, {
      activeApp: socket.handshake?.auth?.activeApp || 'desktop',
      visitorTag: socket.handshake?.auth?.visitorTag,
    })

    try {
      const snapshot = await getTelemetrySnapshot()
      socket.emit(SOCKET_EVENTS.SYSTEM_TELEMETRY, snapshot)
    } catch {
      // ignore initial snapshot error
    }

    socket.on(SOCKET_EVENTS.OS_HEARTBEAT, (payload = {}) => {
      heartbeatSocket(socket.id, payload)
    })

    socket.on('disconnect', async () => {
      await unregisterSocket(socket.id)
    })
  })

  if (telemetryInterval) clearInterval(telemetryInterval)
  telemetryInterval = setInterval(() => {
    broadcastTelemetry()
  }, 10_000)
  telemetryInterval.unref()

  return ioServer
}

export async function closeSocketServer() {
  if (telemetryInterval) {
    clearInterval(telemetryInterval)
    telemetryInterval = null
  }
  setIo(null)
  if (ioServer) {
    await new Promise((resolve) => {
      ioServer.close(() => resolve())
    })
    ioServer = null
  }
}
