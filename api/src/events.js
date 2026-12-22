// Host-side API: the host's events, their guest books, and paper envelopes.
import { randomBytes } from 'node:crypto'
import { Router } from 'express'
import { HttpError } from './errors.js'
import { parse, newEvent, eventPatch, cashGift } from './validate.js'
import { quotaStatus, photoLimit } from '../../shared/rules.js'

const COLS = { title: 'title', hosts: 'hosts', date: 'date', venue: 'venue', promptpay: 'promptpay', accountName: 'account_name', signTheme: 'sign_theme', signSize: 'sign_size', photos: 'photos' }

const day = (d) => String(d).slice(0, 10)
const ms = (d) => new Date(d).getTime()

export function eventOut(e) {
  return {
    slug: e.slug, type: e.type, title: e.title, hosts: e.hosts, date: day(e.date), venue: e.venue,
    promptpay: e.promptpay, accountName: e.account_name, plan: e.plan,
    signTheme: e.sign_theme || undefined, signSize: e.sign_size || undefined,
    photos: e.photos || [], paid: e.paid, paidAt: e.paid_at ? ms(e.paid_at) : null, createdAt: ms(e.created_at),
  }
}

const giftRow = (g) => ({ id: g.id, name: g.name, message: g.message, amount: Number(g.amount), method: g.method, hasSlip: g.has_slip, createdAt: ms(g.created_at) })

// Loads an event the signed-in host owns. Someone else's event looks like no event.
export async function ownEvent(db, req) {
  const [e] = await db.query('select * from events where slug = $1 and host_id = $2 and deleted_at is null', [req.params.slug, req.user.id])
  if (!e) throw new HttpError(404, 'not_found')
  return e
}

async function guestBook(db, e) {
  const rows = (await db.query(
    'select id, name, message, amount, method, created_at, slip is not null as has_slip from gifts where event_slug = $1 order by created_at, id',
    [e.slug],
  )).map(giftRow)
  const q = quotaStatus(eventOut(e), rows)
  return { rows, q }
}

export function eventsRouter({ db }) {
  const r = Router()

  // The dashboard polls every few seconds. "no-cache" makes the browser ask again
  // with the ETag Express already sends, so an unchanged guest book costs a 304
  // with no body instead of the whole list.
  r.use((req, res, next) => {
    if (req.method === 'GET') res.set('cache-control', 'private, no-cache')
    next()
  })

  r.get('/events', async (req, res) => {
    const rows = await db.query(
      `select e.*, coalesce(sum(g.amount), 0) as total, count(g.id)::int as gift_count
       from events e left join gifts g on g.event_slug = e.slug
       where e.host_id = $1 and e.deleted_at is null group by e.slug order by e.created_at desc`,
      [req.user.id],
    )
    res.json(rows.map((e) => ({ ...eventOut(e), total: Number(e.total), giftCount: e.gift_count })))
  })

  r.post('/events', async (req, res) => {
    const b = parse(newEvent, req.body)
    // Short, unguessable slug: the guest link is public, the list of events is not.
    const slug = `${b.type}-${randomBytes(4).toString('hex')}`
    const [e] = await db.query(
      // A free event needs no payment, so it opens to guests straight away.
      `insert into events (slug, host_id, type, title, hosts, date, venue, promptpay, account_name, plan, paid, paid_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, case when $11 then now() end) returning *`,
      [slug, req.user.id, b.type, b.title, b.hosts, b.date, b.venue, b.promptpay, b.accountName, b.plan, b.plan === 'free'],
    )
    res.status(201).json(eventOut(e))
  })

  r.get('/events/:slug', async (req, res) => {
    res.json(eventOut(await ownEvent(db, req)))
  })

  r.patch('/events/:slug', async (req, res) => {
    const e = await ownEvent(db, req)
    const b = parse(eventPatch, req.body)
    if (b.photos && b.photos.length > photoLimit(eventOut(e))) throw new HttpError(400, 'too_many_photos', { limit: photoLimit(eventOut(e)) })
    // Once a guest has transferred, the receiving account is fixed: someone who took over
    // a host's session must not be able to send the rest of the guests' money elsewhere.
    const moves = (b.promptpay !== undefined && b.promptpay !== e.promptpay) || (b.accountName !== undefined && b.accountName !== e.account_name)
    if (moves) {
      const [t] = await db.query(`select count(*)::int as n from gifts where event_slug = $1 and method = 'transfer'`, [e.slug])
      if (t.n > 0) throw new HttpError(409, 'promptpay_locked')
    }
    const keys = Object.keys(b)
    if (!keys.length) return res.json(eventOut(e))
    const sets = keys.map((k, i) => `${COLS[k]} = $${i + 2}`)
    const vals = keys.map((k) => (k === 'photos' ? JSON.stringify(b[k]) : b[k]))
    const [u] = await db.query(`update events set ${sets.join(', ')} where slug = $1 returning *`, [e.slug, ...vals])
    res.json(eventOut(u))
  })

  // Delete an event. Guests' names, wishes and slips are erased for good; the event
  // row stays hidden so payment records keep pointing at something.
  r.delete('/events/:slug', async (req, res) => {
    const e = await ownEvent(db, req)
    await db.tx(async (t) => {
      await t.query('delete from gifts where event_slug = $1', [e.slug])
      await t.query('update events set deleted_at = now(), photos = $2 where slug = $1', [e.slug, '[]'])
    })
    res.status(204).end()
  })

  // The guest book. Names past the plan's quota never leave the server until the host upgrades.
  r.get('/events/:slug/gifts', async (req, res) => {
    const e = await ownEvent(db, req)
    const { rows, q } = await guestBook(db, e)
    const total = rows.reduce((s, g) => s + g.amount, 0)
    res.json({
      total,
      quota: { plan: q.plan.id, used: q.used, quota: q.quota === Infinity ? null : q.quota, near: q.near, over: q.over, hidden: q.locked.size },
      gifts: rows.map((g) => (q.locked.has(g.id) ? { ...g, name: null, message: null, hasSlip: false, locked: true } : g)),
    })
  })

  r.get('/events/:slug/gifts/:id/slip', async (req, res) => {
    const e = await ownEvent(db, req)
    const { q } = await guestBook(db, e)
    if (q.locked.has(req.params.id)) throw new HttpError(402, 'upgrade_required')
    const [g] = await db.query('select slip, slip_type from gifts where id = $1 and event_slug = $2 and slip is not null', [req.params.id, e.slug])
    if (!g) throw new HttpError(404, 'not_found')
    res.set('cache-control', 'private, no-store').type(g.slip_type).send(Buffer.from(g.slip))
  })

  // Paper envelopes the host writes down. These never count toward the quota.
  r.post('/events/:slug/gifts', async (req, res) => {
    const e = await ownEvent(db, req)
    const b = parse(cashGift, req.body)
    const [g] = await db.query(
      `insert into gifts (event_slug, name, message, amount, method) values ($1, $2, $3, $4, 'cash')
       returning id, name, message, amount, method, created_at, false as has_slip`,
      [e.slug, b.name, b.message, b.amount],
    )
    res.status(201).json(giftRow(g))
  })

  r.delete('/events/:slug/gifts/:id', async (req, res) => {
    const e = await ownEvent(db, req)
    const out = await db.query('delete from gifts where id = $1 and event_slug = $2 returning id', [req.params.id, e.slug])
    if (!out.length) throw new HttpError(404, 'not_found')
    res.json({ ok: true })
  })

  // CSV for Excel. Over quota, the export waits for the upgrade, like the hidden names.
  r.get('/events/:slug/export.csv', async (req, res) => {
    const e = await ownEvent(db, req)
    const { rows, q } = await guestBook(db, e)
    if (q.over) throw new HttpError(402, 'upgrade_required')
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const lines = [['ชื่อ', 'คำอวยพร', 'ช่องทาง', 'จำนวน', 'เวลา'], ...rows.map((g) => [g.name, g.message, g.method === 'cash' ? 'ซองกระดาษ' : 'โอน', g.amount, new Date(g.createdAt).toISOString()])]
    res.set('content-disposition', `attachment; filename="${encodeURIComponent(e.slug)}.csv"`)
      .type('text/csv; charset=utf-8')
      .send('\uFEFF' + lines.map((l) => l.map(esc).join(',')).join('\r\n'))
  })

  return r
}
