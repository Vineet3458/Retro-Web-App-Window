import fs from 'fs'
import path from 'path'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import env from './config/env.js'
import apiRouter from './routes/index.js'
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js'

const app = express()

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
)

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.allowedOrigins.includes(origin)) {
        return callback(null, true)
      }
      if (!env.isProd) {
        return callback(null, true)
      }
      return callback(new Error(`CORS blocked origin: ${origin}`))
    },
    credentials: true,
  })
)

app.use(morgan(env.isProd ? 'combined' : 'dev'))
app.use(express.json({ limit: '3mb' }))
app.use(express.urlencoded({ extended: true, limit: '3mb' }))

app.use('/api', apiRouter)

const clientDistDir = path.resolve(env.repoRoot, 'client', 'dist')
const clientIndexHtml = path.join(clientDistDir, 'index.html')

if (env.isProd && fs.existsSync(clientIndexHtml)) {
  app.use(express.static(clientDistDir))
  app.get(/^\/(?!api|socket\.io).*/, (_req, res) => {
    res.sendFile(clientIndexHtml)
  })
} else if (!env.isProd && fs.existsSync(clientIndexHtml)) {
  // Optional static preview support if built locally
  app.get('/', (_req, res) => {
    res.json({
      ok: true,
      data: {
        message: 'PixelOS 98 MERN API server is running',
        apiBase: '/api',
      },
    })
  })
}

app.use(notFoundHandler)
app.use(errorHandler)

export default app
