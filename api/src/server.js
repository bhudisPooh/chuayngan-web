import { mkdir } from 'node:fs/promises'
import { config, checkConfig } from './config.js'
import { createDb } from './db/index.js'
import { migrate } from './db/migrate.js'
import { createApp } from './app.js'
import { startRetention } from './retention.js'

const problems = checkConfig(config)
if (problems.length) {
  console.error('[api] refusing to start:\n - ' + problems.join('\n - '))
  process.exit(1)
}

if (config.databaseUrl.startsWith('file:')) await mkdir(config.databaseUrl.slice(5), { recursive: true })
const db = await createDb(config.databaseUrl)
const applied = await migrate(db)
if (applied.length) console.log(`[api] migrations applied: ${applied.join(', ')}`)

startRetention(db)
createApp({ db, config }).listen(config.port, () => {
  console.log(`[api] ${config.env} on :${config.port} · db ${db.kind} · payments ${config.paymentMode} · dev login ${config.devLogin ? 'on' : 'off'}`)
})
