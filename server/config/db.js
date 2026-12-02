import fs from 'fs/promises'
import path from 'path'
import mongoose from 'mongoose'
import env from './env.js'

let dbMode = 'json-fallback'
let lastError = null
let connectedAt = null
let listenersAttached = false

mongoose.set('strictQuery', true)

function attachListeners() {
  if (listenersAttached) return
  listenersAttached = true

  mongoose.connection.on('connected', () => {
    dbMode = 'mongodb'
    lastError = null
    connectedAt = new Date().toISOString()
  })

  mongoose.connection.on('reconnected', () => {
    dbMode = 'mongodb'
    lastError = null
  })

  mongoose.connection.on('error', (err) => {
    lastError = err?.message || String(err)
  })

  mongoose.connection.on('disconnected', () => {
    if (dbMode === 'mongodb') {
      // Keep error info visible if unexpected disconnect happened
      lastError = lastError || 'MongoDB connection closed'
    }
  })
}

async function ensureJsonFallbackFile() {
  const dir = path.dirname(env.jsonDbPath)
  await fs.mkdir(dir, { recursive: true })
  try {
    await fs.access(env.jsonDbPath)
  } catch {
    const emptyStore = {
      vfsNodes: [],
      portfolioProfiles: [],
      messages: [],
      osSettings: [],
      highScores: [],
      systemEvents: [],
    }
    await fs.writeFile(env.jsonDbPath, JSON.stringify(emptyStore, null, 2), 'utf8')
  }
}

/**
 * Connect to MongoDB using serverSelectionTimeoutMS (default 3000ms).
 * Automatically falls back to atomic JSON persistence if MongoDB is unreachable.
 */
export async function connectDatabase({ uri = env.mongodbUri, timeoutMs = env.mongoTimeoutMs } = {}) {
  attachListeners()

  if (!uri || uri === 'json-fallback' || process.env.USE_JSON_FALLBACK === 'true') {
    await ensureJsonFallbackFile()
    dbMode = 'json-fallback'
    connectedAt = new Date().toISOString()
    lastError = uri === 'json-fallback' ? 'Forced JSON fallback mode' : null
    console.warn(`[db] Using JSON persistence fallback at ${env.jsonDbPath}`)
    return { mode: dbMode, path: env.jsonDbPath }
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: timeoutMs,
    })
    dbMode = 'mongodb'
    lastError = null
    connectedAt = new Date().toISOString()
    console.log(`[db] Connected to MongoDB (${mongoose.connection.host}:${mongoose.connection.port}/${mongoose.connection.name})`)
    return { mode: dbMode, uri }
  } catch (err) {
    lastError = err?.message || 'Unable to connect to MongoDB'
    try {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect()
      }
    } catch {
      // ignore cleanup error
    }
    await ensureJsonFallbackFile()
    dbMode = 'json-fallback'
    connectedAt = new Date().toISOString()
    console.warn(`[db] MongoDB unavailable (${lastError}). Switched to JSON fallback at ${env.jsonDbPath}`)
    return { mode: dbMode, error: lastError, path: env.jsonDbPath }
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
}

export function getDbMode() {
  return dbMode
}

export function getDbStatus() {
  return {
    mode: dbMode,
    readyState: mongoose.connection.readyState,
    dbName: dbMode === 'mongodb' ? mongoose.connection.name : 'json-fallback',
    host: dbMode === 'mongodb' ? mongoose.connection.host : env.jsonDbPath,
    connectedAt,
    lastError,
  }
}
