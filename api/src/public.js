// Guest-side API: what anyone with the QR link may see and do. No sign-in.
import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { HttpError } from './errors.js'
import { parse, guestGift } from './validate.js'

export function publicRouter({ db, limiter = true }) {
  const r = Router()

  // Only what the guest needs to pay the host. Never the guest book.
  r.get('/public/events/:slug', async (req, res) => {
    const [e] = await db.query('select slug, type, title, hosts, date, venue, promptpay, account_name, sign_theme, paid from events where slug = $1', [req.params.slug])
    if (!e) throw new HttpError(404, 'not_found')
    res.json({
      slug: e.slug, type: e.type, title: e.title, hosts: e.hosts, date: String(e.date).slice(0, 10),
      venue: e.venue, promptpay: e.promptpay, accountName: e.account_name, signTheme: e.sign_theme || undefined,
      open: e.paid,
    })
  })

  // Slows down anyone flooding a guest book; a real guest sends one or two.
  const slow = limiter
    ? rateLimit({ windowMs: 10 * 60e3, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'too_many_requests' } })
    : (req, res, next) => next()

  r.post('/public/events/:slug/gifts', slow, async (req, res) => {
    const [e] = await db.query('select slug, paid from events where slug = $1', [req.params.slug])
    if (!e) throw new HttpError(404, 'not_found')
    if (!e.paid) throw new HttpError(409, 'event_not_open')
    const b = parse(guestGift, req.body)
    let slip = null
    let slipType = null
    if (b.slip) {
      const comma = b.slip.indexOf(',')
      slipType = b.slip.slice(5, b.slip.indexOf(';'))
      slip = Buffer.from(b.slip.slice(comma + 1), 'base64')
    }
    // TODO: verify the slip with a slip-check service before trusting the amount.
    const [g] = await db.query(
      `insert into gifts (event_slug, name, message, amount, method, slip, slip_type)
       values ($1, $2, $3, $4, 'transfer', $5, $6) returning id`,
      [e.slug, b.name, b.message, b.amount, slip, slipType],
    )
    res.status(201).json({ id: g.id })
  })

  return r
}
