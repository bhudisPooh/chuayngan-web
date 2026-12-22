// Service fees: the plan price at checkout, and the difference on upgrade.
// demo: every payment succeeds at once. omise: paid only after we read the charge
// back from Omise ourselves. slip: the host transfers by PromptPay straight to our
// account and uploads the slip; SlipOK checks it with the bank before anything opens.
import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { HttpError } from './errors.js'
import { parse, checkout, upgrade, slipUpload } from './validate.js'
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

// SlipOK error codes we tell the host about; anything else is our setup or theirs.
const SLIP_ERRORS = {
  1012: [409, 'slip_used'],
  1013: [400, 'slip_wrong_amount'],
  1014: [400, 'slip_wrong_receiver'],
  1006: [400, 'slip_invalid'],
  1007: [400, 'slip_invalid'],
  1008: [400, 'slip_invalid'],
  1011: [400, 'slip_invalid'],
  1009: [503, 'slip_check_busy'],
  1010: [503, 'slip_check_busy'],
}

export function slipokClient({ branchId, apiKey, fetchImpl = fetch, log = console }) {
  return {
    // Checks a slip image with the bank: real, unused, paid to our account, for `amount`.
    async verify({ image, type, amount }) {
      const form = new FormData()
      form.append('files', new Blob([image], { type }), `slip.${type.split('/')[1] || 'jpg'}`)
      form.append('log', 'true') // SlipOK checks the receiving account and refuses a slip it has seen
      form.append('amount', String(amount))
      let res, body
      try {
        res = await fetchImpl(`https://api.slipok.com/api/line/apikey/${encodeURIComponent(branchId)}`, {
          method: 'POST', headers: { 'x-authorization': apiKey }, body: form,
        })
        body = await res.json()
      } catch {
        throw new HttpError(503, 'slip_check_busy')
      }
      if (res.ok && body?.success && body.data?.transRef) return body.data
      const code = Number(body?.code ?? body?.data?.code)
      const known = SLIP_ERRORS[code]
      if (known) throw new HttpError(known[0], known[1])
      log.error?.(`slipok refused: http ${res.status} code ${code || 'none'}`) // quota, key or branch: ours to fix
      throw new HttpError(503, 'payments_not_ready')
    },
  }
}

const slipReady = (s) => Boolean(s?.branchId && s?.apiKey && s?.promptpay)

// Our own check that a slip paid us, on top of SlipOK's (which only works when the
// branch has our bank account bound). Banks print the PromptPay masked, e.g.
// "xxx-xxx-5678": every digit they do show must match ours, counted from the right.
// A slip that shows no digits must at least carry our account holder's first name.
export function receiverMatches(receiver, { promptpay, accountName }) {
  let shown = String(receiver?.proxy?.value ?? '').replace(/[^0-9xX*]/g, '')
  if (/^66\d{9}$/.test(shown)) shown = `0${shown.slice(2)}` // +66 812345678
  if ((shown.match(/\d/g) || []).length >= 3) {
    if (shown.length > promptpay.length) return false
    const ours = promptpay.slice(-shown.length)
    return [...shown].every((c, i) => !/\d/.test(c) || c === ours[i])
  }
  const first = String(accountName || '').replace(/^(นาย|นางสาว|นาง|น\.ส\.|mr\.?|mrs\.?|ms\.?|miss)\s*/i, '').trim().split(/\s+/)[0]?.toLowerCase()
  if (!first) return false
  const names = [receiver?.displayName, receiver?.name, receiver?.nameTh, receiver?.nameEn].filter(Boolean).map((n) => String(n).toLowerCase())
  return names.some((n) => n.includes(first))
}

const paymentOut =(p, extra = {}) => ({ id: p.id, kind: p.kind, plan: p.plan, amount: p.amount, status: p.status, ...extra })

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

export function paymentsRouter({ db, config, omise, slipok, limiter = true, log = console }) {
  const r = Router()

  async function charge(req, e, kind, plan, amount, b) {
    if (config.paymentMode === 'omise' && !config.omise.secretKey) throw new HttpError(503, 'payments_not_ready')
    if (config.paymentMode === 'slip') {
      if (!slipReady(config.slip)) throw new HttpError(503, 'payments_not_ready')
      if (b.method !== 'promptpay') throw new HttpError(400, 'method_not_available')
      // One open slip payment per event: an older unpaid one is closed, not left hanging.
      await db.query(`update payments set status = 'failed' where event_slug = $1 and status = 'pending' and provider = 'slip'`, [e.slug])
      const [p] = await db.query(
        `insert into payments (event_slug, kind, plan, amount, method, provider) values ($1, $2, $3, $4, 'promptpay', 'slip') returning *`,
        [e.slug, kind, plan, amount],
      )
      return paymentOut(p, { payTo: { promptpay: config.slip.promptpay, accountName: config.slip.accountName } })
    }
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

  // The host uploads the transfer slip. SlipOK confirms it with the bank; we also keep
  // each bank reference once, so one slip can never pay for two things.
  const slipLimit = limiter
    ? rateLimit({ windowMs: 60 * 60 * 1000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false,
      keyGenerator: (req) => req.params.slug, handler: (req, res) => res.status(429).json({ error: 'too_many_requests' }) })
    : (req, res, next) => next()
  r.post('/events/:slug/payments/:id/slip', slipLimit, async (req, res) => {
    if (config.paymentMode !== 'slip') throw new HttpError(404, 'not_found')
    const e = await ownEvent(db, req)
    const [p] = await db.query('select * from payments where id = $1 and event_slug = $2', [req.params.id, e.slug])
    if (!p) throw new HttpError(404, 'not_found')
    if (p.status === 'paid') return res.json(paymentOut(p))
    if (p.status !== 'pending' || p.provider !== 'slip') throw new HttpError(409, 'payment_closed')
    const b = parse(slipUpload, req.body)
    const slip = await slipok.verify({
      image: Buffer.from(b.slip.slice(b.slip.indexOf(',') + 1), 'base64'),
      type: b.slip.slice(5, b.slip.indexOf(';')),
      amount: p.amount,
    })
    if (!(Number(slip.amount) >= p.amount)) throw new HttpError(400, 'slip_wrong_amount')
    if (!receiverMatches(slip.receiver, config.slip)) {
      // Field names only, never values: enough to see what the bank sent.
      log.error?.(`slip receiver mismatch: receiver fields ${Object.keys(slip.receiver || {}).join(',') || 'none'}`)
      throw new HttpError(400, 'slip_wrong_receiver')
    }
    try {
      const [own] = await db.query(`update payments set provider_ref = $2 where id = $1 and status = 'pending' returning id`, [p.id, `slip:${slip.transRef}`])
      if (!own) throw new HttpError(409, 'payment_closed')
    } catch (err) {
      if (err.code === '23505') throw new HttpError(409, 'slip_used') // provider_ref is unique
      throw err
    }
    await settle(db, p.id)
    res.json(paymentOut({ ...p, status: 'paid' }))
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
