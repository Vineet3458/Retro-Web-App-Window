import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const serverRoot = path.resolve(__dirname, '..')
const repoRoot = path.resolve(serverRoot, '..')

// Load repo root .env first, then server/.env (without overwriting existing process.env)
dotenv.config({ path: path.join(repoRoot, '.env') })
dotenv.config({ path: path.join(serverRoot, '.env') })

const parseOrigins = (raw) => {
  const base = (raw || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  const devDefaults = ['http://localhost:5173', 'http://127.0.0.1:5173']
  return Array.from(new Set([...base, ...devDefaults]))
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pixelos98',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  allowedOrigins: parseOrigins(process.env.CLIENT_URL),
  adminPin: process.env.ADMIN_PIN || '1998',
  mongoTimeoutMs: Number(process.env.MONGO_TIMEOUT_MS) || 3000,
  jsonDbPath: process.env.JSON_DB_PATH || path.join(serverRoot, 'data', 'db.json'),
  serverRoot,
  repoRoot,
}

export default env
