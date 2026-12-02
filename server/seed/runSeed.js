import { connectDatabase, disconnectDatabase, getDbMode } from '../config/db.js'
import { seedIfEmpty } from '../services/seedService.js'

async function run() {
  const force = process.argv.includes('--force')
  const conn = await connectDatabase()
  console.log(`[seed] Database mode: ${getDbMode()} (${conn.uri || conn.path})`)

  const summary = await seedIfEmpty({ force })
  console.log('[seed] Summary:', JSON.stringify(summary))

  await disconnectDatabase()
  process.exit(0)
}

run().catch((err) => {
  console.error('[seed] Failed:', err)
  process.exit(1)
})
