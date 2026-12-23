// A stand-in for the API inside each golden test, so screenshots never depend on a
// running server or on what earlier tests saved. It follows the real API's answers
// (api/src/*.js) and uses the same shared rules for quotas; the API's own behaviour
// is covered by api/test.
import { quotaStatus, planFor, PLANS } from '../../../shared/rules.js'

const json = (route, status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })

export async function fakeApi(page, data, { signedIn = true, payments = 'demo' } = {}) {
  const state = { signedIn, events: structuredClone(data.events), gifts: structuredClone(data.gifts), seq: 0 }
  const find = (slug) => state.events.find((e) => e.slug === slug)
  const giftsOf = (slug) => state.gifts.filter((g) => g.eventSlug === slug).sort((a, b) => a.createdAt - b.createdAt)
  const eventOut = (e) => ({ photos: [], ...e, paid: e.paid !== false })
  const giftOut = ({ eventSlug, ...g }) => ({ hasSlip: g.method === 'transfer', ...g })

  await page.route(/\/(api|auth)\//, async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const p = url.pathname
    const m = req.method()
    const body = req.postData() ? JSON.parse(req.postData()) : {}
    let x

    if (p === '/api/options') return json(route, 200, { login: { line: false, dev: true }, payments, omisePublicKey: null })
    if (p === '/auth/dev-login') { state.signedIn = true; return json(route, 200, { ok: true }) }
    if (p === '/auth/logout') { state.signedIn = false; return json(route, 200, { ok: true }) }

    if ((x = p.match(/^\/api\/public\/events\/([^/]+)$/))) {
      const e = find(x[1])
      if (!e) return json(route, 404, { error: 'not_found' })
      const { slug, type, title, hosts, date, venue, promptpay, accountName, signTheme } = e
      return json(route, 200, { slug, type, title, hosts, date, venue, promptpay, accountName, signTheme, open: e.paid !== false })
    }
    if ((x = p.match(/^\/api\/public\/events\/([^/]+)\/gifts$/))) {
      const e = find(x[1])
      if (!e) return json(route, 404, { error: 'not_found' })
      if (e.paid === false) return json(route, 409, { error: 'event_not_open' })
      const id = `new${++state.seq}`
      state.gifts.push({ id, eventSlug: e.slug, name: body.name, message: body.message || '', amount: body.amount, method: 'transfer', createdAt: Date.now() })
      return json(route, 201, { id })
    }

    if (!state.signedIn) return json(route, 401, { error: 'sign_in_required' })
    if (p === '/api/me') return json(route, 200, { id: 'host-1', name: 'เจ้าภาพทดลอง', picture: null })

    if (p === '/api/events') {
      if (m === 'POST') {
        const e = { ...body, slug: `${body.type}-${String(++state.seq).padStart(8, '0')}`, paid: body.plan === 'free', createdAt: Date.now(), photos: [] }
        state.events.push(e)
        return json(route, 201, eventOut(e))
      }
      return json(route, 200, [...state.events].sort((a, b) => b.createdAt - a.createdAt).map((e) => {
        const gs = giftsOf(e.slug)
        return { ...eventOut(e), total: gs.reduce((s, g) => s + g.amount, 0), giftCount: gs.length }
      }))
    }

    if ((x = p.match(/^\/api\/events\/([^/]+)(\/.*)?$/))) {
      const e = find(x[1])
      if (!e) return json(route, 404, { error: 'not_found' })
      const rest = x[2] || ''
      if (rest === '' && m === 'GET') return json(route, 200, eventOut(e))
      if (rest === '' && m === 'PATCH') { Object.assign(e, body); return json(route, 200, eventOut(e)) }
      if (rest === '' && m === 'DELETE') { state.events = state.events.filter((x) => x !== e); return route.fulfill({ status: 204 }) }
      if (rest === '/gifts' && m === 'GET') {
        const gs = giftsOf(e.slug)
        const q = quotaStatus(eventOut(e), gs)
        return json(route, 200, {
          total: gs.reduce((s, g) => s + g.amount, 0),
          quota: { plan: q.plan.id, used: q.used, quota: q.quota === Infinity ? null : q.quota, near: q.near, over: q.over, hidden: q.locked.size },
          gifts: gs.map(giftOut).map((g) => (q.locked.has(g.id) ? { ...g, name: null, message: null, hasSlip: false, locked: true } : g)),
        })
      }
      if (rest === '/gifts' && m === 'POST') {
        const g = { id: `new${++state.seq}`, eventSlug: e.slug, name: body.name, message: body.message || '', amount: body.amount, method: 'cash', createdAt: Date.now() }
        state.gifts.push(g)
        return json(route, 201, giftOut(g))
      }
      if ((x = rest.match(/^\/gifts\/([^/]+)$/)) && m === 'DELETE') {
        state.gifts = state.gifts.filter((g) => g.id !== x[1])
        return json(route, 200, { ok: true })
      }
      if (rest === '/checkout' && payments === 'slip') {
        const plan = PLANS.find((pl) => pl.id === body.plan) || planFor(e)
        state.pendingPlan = plan.id
        return json(route, 201, { id: 'pay-1', kind: 'plan', plan: plan.id, amount: plan.price, status: 'pending', payTo: { promptpay: '0812345678', accountName: 'นายตัวอย่าง ทดสอบ' } })
      }
      if (rest === '/payments/pay-1/slip') {
        if (!body.slip?.startsWith('data:image/')) return json(route, 400, { error: 'invalid' })
        Object.assign(e, { paid: true, plan: state.pendingPlan })
        return json(route, 200, { id: 'pay-1', kind: 'plan', plan: state.pendingPlan, status: 'paid' })
      }
      if (rest === '/checkout') {
        const plan = PLANS.find((pl) => pl.id === body.plan) || planFor(e)
        Object.assign(e, { paid: true, plan: plan.id })
        return json(route, 201, { id: 'pay-1', kind: 'plan', plan: plan.id, amount: plan.price, status: 'paid' })
      }
      if (rest === '/upgrade') {
        const from = planFor(e)
        const to = PLANS.find((pl) => pl.id === body.plan)
        e.plan = to.id
        return json(route, 201, { id: 'pay-2', kind: 'upgrade', plan: to.id, amount: to.price - from.price, status: 'paid' })
      }
    }
    return json(route, 404, { error: 'not_found' })
  })
  return state
}
