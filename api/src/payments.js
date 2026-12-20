// Service fees: the plan price at checkout, and the difference on upgrade.
// In demo mode every payment succeeds at once. In omise mode a payment is only
// marked paid after we read the charge back from Omise ourselves.
import { Router } from 'express'
import { HttpError } from './errors.js'
import { parse, checkout, upgrade } from './validate.js'
import { ownEvent, eventOut } from './events.js'
import { PLANS, planFor } from '../../shared/rules.js'

export function omiseClient({ secretKey, fetchImpl = fetch }) {
  const auth = 'Basic ' + Buffer.from(`${secretKey}:`).toString('base64')
  async function call(method, path, form) {
    const res = await fetchImpl(`https://api.omise.co${path}`, {
      method,
      headers: { authorization: auth, ...(form ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) },
      body: form ? new URLSearchParams(form) : undefined,
    })
    const body = await res.json()
    if (!res.ok || body.object === 'error') throw new HttpError(502, 'payment_provider_error', { code: body.code })
    return body
  }
  return {
    createCharge: (form) => call('POST', '/charges', form),
    getCharge: (id) => call('GET', `/charges/${encodeURIComponent(id)}`),
  }
}

const paymentOut = (p, extra = {}) => ({ id: p.id, kind: p.kind, plan: p.plan, amount: p.amount, status: p.status, ...extra })

// Marks a payment paid and applies it to the event, once, however many times it is called.
async function settle(db, paymentId) {
  return db.tx(async (t) => {
    const [p] = await t.query(`update payments set status = 'paid', paid_at = now() where id = $1 and status = 'pending' returning *`, [paymentId])
    if (!p) return null
    if (p.kind === 'plan') await t.query('update events set paid = true, paid_at = now(), plan = $2 where slug = $1', [p.event_slug, p.plan])
    else await t.query('update events set plan = $2 where slug = $1', [p.event_slug, p.plan])
    return p
  })
}

export function paymentsRouter({ db, config, omise }) {
  const r = Router()

  async function charge(req, e, kind, plan, amount, b) {
    if (config.paymentMode === 'omise' && !config.omise.secretKey) throw new HttpError(503, 'payments_not_ready')
    const [p] = await db.query(
      `insert into payments (event_slug, kind, plan, amount, method, provider) values ($1, $2, $3, $4, $5, $6) returning *`,
      [e.slug, kind, plan, amount, b.method, config.paymentMode],
    )
    if (config.paymentMode === 'demo') {
      await settle(db, p.id)
      return paymentOut({ ...p, status: 'paid' })
    }
    const form = {
      amount: String(amount * 100), currency: 'thb',
      'metadata[payment_id]': p.id, 'metadata[event]': e.slug, description: `ช่วยงาน ${kind} ${plan} ${e.slug}`,
      ...(b.method === 'promptpay'
        ? { 'source[type]': 'promptpay' }
        : { card: b.token, return_uri: `${config.appOrigin}/host/events/${e.slug}/checkout?payment=${p.id}` }),
    }
    const c = await omise.createCharge(form)
    await db.query('update payments set provider_ref = $2 where id = $1', [p.id, c.id])
    if (c.status === 'successful') {
      await settle(db, p.id)
      return paymentOut({ ...p, status: 'paid' })
    }
    if (c.status === 'failed') {
      await db.query(`update payments set status = 'failed' where id = $1`, [p.id])
      return paymentOut({ ...p, status: 'failed' }, { reason: c.failure_code })
    }
    return paymentOut(p, {
      qr: c.source?.scannable_code?.image?.download_uri, // PromptPay: show this QR to the host
      authorizeUri: c.authorize_uri, // card with 3-D Secure: send the browser here
    })
  }

  r.post('/events/:slug/checkout', async (req, res) => {
    const e = await ownEvent(db, req)
    if (e.paid) throw new HttpError(409, 'already_paid')
    const b = parse(checkout, req.body)
    const plan = b.plan ? PLANS.find((p) => p.id === b.plan) : planFor(eventOut(e))
    res.status(201).json(await charge(req, e, 'plan', plan.id, plan.price, b))
  })

  // Upgrades charge only the difference between the plans.
  r.post('/events/:slug/upgrade', async (req, res) => {
    const e = await ownEvent(db, req)
    if (!e.paid) throw new HttpError(409, 'pay_plan_first')
    const b = parse(upgrade, req.body)
    const from = planFor(eventOut(e))
    const to = PLANS.find((p) => p.id === b.plan)
    if (to.price <= from.price) throw new HttpError(400, 'not_an_upgrade')
    res.status(201).json(await charge(req, e, 'upgrade', to.id, to.price - from.price, b))
  })

  // The checkout page polls this while the host scans the PromptPay QR.
  r.get('/events/:slug/payments/:id', async (req, res) => {
    const e = await ownEvent(db, req)
    let [p] = await db.query('select * from payments where id = $1 and event_slug = $2', [req.params.id, e.slug])
    if (!p) throw new HttpError(404, 'not_found')
    if (p.status === 'pending' && config.paymentMode === 'omise' && p.provider_ref) {
      const c = await omise.getCharge(p.provider_ref)
      if (c.status === 'successful') {
        await settle(db, p.id)
        p = { ...p, status: 'paid' }
      }
      else if (c.status === 'failed' || c.status === 'expired') {
        await db.query(`update payments set status = 'failed' where id = $1 and status = 'pending'`, [p.id])
        p = { ...p, status: 'failed' }
      }
    }
    res.json(paymentOut(p))
  })

  return r
}

// Omise calls this when a charge finishes. The body is only a hint: we fetch the
// charge from Omise with our secret key, so a forged webhook cannot mark anything paid.
export function webhookRouter({ db, config, omise }) {
  const r = Router()
  r.post('/webhooks/omise', async (req, res) => {
    if (config.paymentMode !== 'omise') throw new HttpError(404, 'not_found')
    const id = req.body?.data?.id
    if (req.body?.key !== 'charge.complete' || typeof id !== 'string' || !/^chrg_[A-Za-z0-9_]+$/.test(id)) return res.json({ ok: true })
    const c = await omise.getCharge(id)
    const [p] = await db.query('select id from payments where provider_ref = $1', [c.id])
    if (p && c.metadata?.payment_id === p.id) {
      if (c.status === 'successful') await settle(db, p.id)
      else if (c.status === 'failed' || c.status === 'expired') await db.query(`update payments set status = 'failed' where id = $1 and status = 'pending'`, [p.id])
    }
    res.json({ ok: true })
  })
  return r
}
