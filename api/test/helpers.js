import { createHash, randomBytes } from 'node:crypto'
import request from 'supertest'
import { createDb } from '../src/db/index.js'
import { migrate } from '../src/db/migrate.js'
import { createApp } from '../src/app.js'

export const baseConfig = {
  env: 'test', port: 0, appOrigin: 'http://web.test', cookieSecure: false, devLogin: true,
  line: { channelId: 'line-id', channelSecret: 'line-secret', callbackUrl: 'http://web.test/auth/line/callback' },
  paymentMode: 'demo', omise: { secretKey: 'skey_test_x', publicKey: 'pkey_test_x' },
}

export const silent = { error() {} }

// A fresh in-memory Postgres per test file, with the real migrations.
export async function setup(overrides = {}, deps = {}) {
  const db = await createDb('memory://')
  await migrate(db)
  const config = { ...baseConfig, ...overrides }
  const app = createApp({ db, config, rateLimit: false, log: silent, ...deps })
  return { db, app, config }
}

// A signed-in browser: keeps cookies and sends the header every write needs.
export function agent(app) {
  const a = request.agent(app)
  const w = (m) => (url) => a[m](url).set('x-requested-with', 'chuayngan')
  return { get: (url) => a.get(url), post: w('post'), patch: w('patch'), delete: w('delete'), raw: a }
}

export async function signedIn(app) {
  const a = agent(app)
  const r = await a.post('/auth/dev-login')
  if (r.status !== 200) throw new Error(`dev login failed: ${r.status}`)
  return a
}

// A second, unrelated host, made straight in the database.
export async function otherHost(db, app) {
  const [h] = await db.query(`insert into hosts (line_user_id, display_name) values ($1, 'อีกคน') returning id`, [`other-${randomBytes(4).toString('hex')}`])
  const token = randomBytes(32).toString('base64url')
  await db.query(`insert into sessions (token_hash, host_id, expires_at) values ($1, $2, now() + interval '1 day')`, [createHash('sha256').update(token).digest('hex'), h.id])
  const a = agent(app)
  a.raw.set('cookie', `cn_session=${token}`)
  return a
}

export const wedding = (over = {}) => ({
  type: 'wedding', title: 'งานแต่ง ต้น & ฝน', hosts: 'ต้น & ฝน', date: '2027-02-14', venue: 'โรงแรม',
  promptpay: '081-234-5678', accountName: 'นาย ต้น ใจดี', plan: 'basic', ...over,
})

export async function paidEvent(a, over) {
  const e = (await a.post('/api/events').send(wedding(over))).body
  const p = await a.post(`/api/events/${e.slug}/checkout`).send({ method: 'promptpay' })
  if (p.body.status !== 'paid') throw new Error('checkout did not pay')
  return e
}

// Transfer gifts straight into the database, a second apart, oldest first.
export async function addTransfers(db, slug, n) {
  await db.query(
    `insert into gifts (event_slug, name, message, amount, method, created_at)
     select $1, 'แขก ' || i, '', 100, 'transfer', now() - interval '1 day' + (i || ' seconds')::interval
     from generate_series(1, $2::int) as i`,
    [slug, n],
  )
}

// 1x1 transparent PNG
export const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='
