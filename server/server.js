import http from 'http'
import env from './config/env.js'
import { connectDatabase, disconnectDatabase, getDbMode } from './config/db.js'
import { seedIfEmpty } from './services/seedService.js'
import { logSystemEvent } from './services/telemetryService.js'
import { initSocketServer, closeSocketServer } from './sockets/index.js'
import app from './app.js'

const httpServer = http.createServer(app)

async function startServer() {
  await connectDatabase()
  const seedSummary = await seedIfEmpty()

  initSocketServer(httpServer)

  await new Promise((resolve) => {
    httpServer.listen(env.port, resolve)
  })

  await logSystemEvent({
    type: 'BOOT',
    source: 'server',
    message: `PixelOS 98 server booted on port ${env.port} (${getDbMode()})`,
    metadata: { port: env.port, dbMode: getDbMode(), seedSummary },
  })

  console.log(`[server] PixelOS 98 API + Socket.IO listening on http://localhost:${env.port} (${getDbMode()})`)
}

let shuttingDown = false
async function shutdown(signal) {
  if (shuttingDown) return
  shuttingDown = true
  console.log(`\n[server] Received ${signal}, shutting down gracefully...`)
  try {
    await closeSocketServer()
    await new Promise((resolve) => httpServer.close(() => resolve()))
    await disconnectDatabase()
  } catch (err) {
    console.error('[server] Shutdown error:', err)
  } finally {
    process.exit(0)
  }
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

startServer().catch((err) => {
  console.error('[server] Fatal startup error:', err)
  process.exit(1)
})
