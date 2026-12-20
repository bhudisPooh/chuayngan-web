// Host sign-in with LINE Login (OAuth 2.0 + OpenID), and the session cookie.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { Router } from 'express'
import { HttpError } from './errors.js'

const SESSION_COOKIE = 'cn_session'
const STATE_COOKIE = 'cn_oauth'
const SESSION_DAYS = 30

const hash = (token) => createHash('sha256').update(token).digest('hex')
// Only send people back inside the host area of our own site.
const safeNext = (n) => (typeof n === 'string' && /^\/host(\/|$)/.test(n) ? n : '/host')

export function authRouter({ db, config, fetchImpl = fetch }) {
  const r = Router()
  const cookieOpts = { httpOnly: true, sameSite: 'lax', secure: config.cookieSecure, path: '/' }

  async function startSession(res, hostId) {
    const token = randomBytes(32).toString('base64url')
    await db.query(
      `insert into sessions (token_hash, host_id, expires_at) values ($1, $2, now() + interval '${SESSION_DAYS} days')`,
      [hash(token), hostId],
    )
    res.cookie(SESSION_COOKIE, token, { ...cookieOpts, maxAge: SESSION_DAYS * 864e5 })
  }

  async function upsertHost(lineUserId, name, picture) {
    const [h] = await db.query(
      `insert into hosts (line_user_id, display_name, picture_url) values ($1, $2, $3)
       on conflict (line_user_id) do update set display_name = excluded.display_name, picture_url = excluded.picture_url
       returning id`,
      [lineUserId, name || '', picture || null],
    )
    return h.id
  }

  // Step 1: send the browser to LINE with a one-time state we can check on the way back.
  r.get('/auth/line', (req, res) => {
    if (!config.line.channelId) throw new HttpError(503, 'line_not_configured')
    const state = randomBytes(16).toString('base64url')
    const nonce = randomBytes(16).toString('base64url')
    res.cookie(STATE_COOKIE, JSON.stringify({ state, nonce, next: safeNext(req.query.next) }), { ...cookieOpts, maxAge: 10 * 60e3 })
    const q = new URLSearchParams({
      response_type: 'code', client_id: config.line.channelId, redirect_uri: config.line.callbackUrl,
      state, nonce, scope: 'profile openid',
    })
    res.redirect(`https://access.line.me/oauth2/v2.1/authorize?${q}`)
  })

  // Step 2: LINE sends the browser back with a code; trade it for a verified id token.
  r.get('/auth/line/callback', async (req, res) => {
    let saved
    try {
      saved = JSON.parse(req.cookies[STATE_COOKIE] || 'null')
    } catch {
      saved = null
    }
    res.clearCookie(STATE_COOKIE, cookieOpts)
    const state = String(req.query.state || '')
    const ok = saved && state.length === saved.state.length && timingSafeEqual(Buffer.from(state), Buffer.from(saved.state))
    if (!ok || !req.query.code) return res.redirect(`${config.appOrigin}/login?error=line`)

    const tokenRes = await fetchImpl('https://api.line.me/oauth2/v2.1/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code', code: String(req.query.code), redirect_uri: config.line.callbackUrl,
        client_id: config.line.channelId, client_secret: config.line.channelSecret,
      }),
    })
    if (!tokenRes.ok) return res.redirect(`${config.appOrigin}/login?error=line`)
    const { id_token: idToken } = await tokenRes.json()

    // LINE checks the signature, audience and expiry of the id token for us.
    const verifyRes = await fetchImpl('https://api.line.me/oauth2/v2.1/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ id_token: idToken, client_id: config.line.channelId, nonce: saved.nonce }),
    })
    if (!verifyRes.ok) return res.redirect(`${config.appOrigin}/login?error=line`)
    const profile = await verifyRes.json()
    if (!profile.sub) return res.redirect(`${config.appOrigin}/login?error=line`)

    await startSession(res, await upsertHost(profile.sub, profile.name, profile.picture))
    res.redirect(`${config.appOrigin}${saved.next}`)
  })

  // Demo sign-in for local work and tests. Turned off in production by checkConfig.
  r.post('/auth/dev-login', async (req, res) => {
    if (!config.devLogin) throw new HttpError(404, 'not_found')
    await startSession(res, await upsertHost('dev-host', 'เจ้าภาพทดลอง', null))
    res.json({ ok: true })
  })

  r.post('/auth/logout', async (req, res) => {
    const token = req.cookies[SESSION_COOKIE]
    if (token) await db.query('delete from sessions where token_hash = $1', [hash(token)])
    res.clearCookie(SESSION_COOKIE, cookieOpts)
    res.json({ ok: true })
  })

  return r
}

// Puts the signed-in host on req.user, or answers 401.
export function requireHost(db) {
  return async (req, res, next) => {
    const token = req.cookies[SESSION_COOKIE]
    if (!token) throw new HttpError(401, 'sign_in_required')
    const [row] = await db.query(
      `select h.id, h.display_name as name, h.picture_url as picture
       from sessions s join hosts h on h.id = s.host_id
       where s.token_hash = $1 and s.expires_at > now()`,
      [hash(token)],
    )
    if (!row) throw new HttpError(401, 'sign_in_required')
    req.user = row
    next()
  }
}
