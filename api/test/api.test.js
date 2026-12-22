import { test, describe, before } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { setup, agent, signedIn, otherHost, wedding, paidEvent, addTransfers, PNG } from './helpers.js'
import { checkConfig } from '../src/config.js'
import { slipokClient, receiverMatches } from '../src/payments.js'
import { HttpError } from '../src/errors.js'
import { purgeOldGifts, purgeOldSlips, startRetention } from '../src/retention.js'

describe('ระบบพื้นฐาน', () => {
  let app
  before(async () => ({ app } = await setup()))

  test('health', async () => {
    const r = await request(app).get('/api/health')
    assert.equal(r.status, 200)
    assert.deepEqual(r.body, { ok: true })
  })

  test('หน้าเจ้าภาพต้องเข้าสู่ระบบ', async () => {
    const r = await request(app).get('/api/events')
    assert.equal(r.status, 401)
    assert.equal(r.body.error, 'sign_in_required')
  })

  test('คำขอที่เปลี่ยนข้อมูลโดยไม่มี header ถูกปฏิเสธ (กัน CSRF)', async () => {
    const r = await request(app).post('/auth/dev-login')
    assert.equal(r.status, 403)
    assert.equal(r.body.error, 'bad_origin')
  })

  test('เข้าสู่ระบบทดลอง ได้ cookie httpOnly และ /api/me', async () => {
    const a = agent(app)
    const r = await a.post('/auth/dev-login')
    assert.equal(r.status, 200)
    const cookie = r.headers['set-cookie'].join(';')
    assert.match(cookie, /cn_session=/)
    assert.match(cookie, /HttpOnly/i)
    assert.match(cookie, /SameSite=Lax/i)
    const me = await a.get('/api/me')
    assert.equal(me.body.name, 'เจ้าภาพทดลอง')
  })

  test('ออกจากระบบแล้ว session ใช้ไม่ได้อีก', async () => {
    const a = await signedIn(app)
    assert.equal((await a.get('/api/me')).status, 200)
    await a.post('/auth/logout')
    assert.equal((await a.get('/api/me')).status, 401)
  })

  test('ปิดเข้าสู่ระบบทดลองได้', async () => {
    const { app: prod } = await setup({ devLogin: false })
    const r = await agent(prod).post('/auth/dev-login')
    assert.equal(r.status, 404)
  })
})

describe('งาน', () => {
  let app, db, a
  before(async () => {
    ;({ app, db } = await setup())
    a = await signedIn(app)
  })

  test('สร้างงาน: ยังไม่จ่าย เก็บพร้อมเพย์เป็นตัวเลขล้วน', async () => {
    const r = await a.post('/api/events').send(wedding())
    assert.equal(r.status, 201)
    assert.match(r.body.slug, /^wedding-[0-9a-f]{8}$/)
    assert.equal(r.body.paid, false)
    assert.equal(r.body.promptpay, '0812345678')
    assert.equal(r.body.date, '2027-02-14')
  })

  test('ข้อมูลผิดได้ 400 พร้อมบอกช่องที่ผิด', async () => {
    const r = await a.post('/api/events').send(wedding({ promptpay: '12345', plan: 'gold' }))
    assert.equal(r.status, 400)
    const paths = r.body.details.map((d) => d.path)
    assert.ok(paths.includes('promptpay'))
    assert.ok(paths.includes('plan'))
  })

  test('รายการงานมียอดรวม', async () => {
    const e = await paidEvent(a)
    await a.post(`/api/events/${e.slug}/gifts`).send({ name: 'ป้า', amount: 500 })
    const list = (await a.get('/api/events')).body
    const row = list.find((x) => x.slug === e.slug)
    assert.equal(row.total, 500)
    assert.equal(row.giftCount, 1)
  })

  test('งานของคนอื่นเหมือนไม่มีอยู่', async () => {
    const e = (await a.post('/api/events').send(wedding())).body
    const b = await otherHost(db, app)
    assert.equal((await b.get(`/api/events/${e.slug}`)).status, 404)
    assert.equal((await b.get(`/api/events/${e.slug}/gifts`)).status, 404)
    assert.equal((await b.patch(`/api/events/${e.slug}`).send({ title: 'ยึด' })).status, 404)
    assert.ok(!(await b.get('/api/events')).body.some((x) => x.slug === e.slug))
  })

  test('แก้ข้อมูลงานได้ แต่แก้แพ็กเองไม่ได้', async () => {
    const e = (await a.post('/api/events').send(wedding())).body
    const ok = await a.patch(`/api/events/${e.slug}`).send({ title: 'ชื่อใหม่', signTheme: 'sage', signSize: 'tent' })
    assert.equal(ok.status, 200)
    assert.equal(ok.body.title, 'ชื่อใหม่')
    assert.equal(ok.body.signSize, 'tent')
    const no = await a.patch(`/api/events/${e.slug}`).send({ plan: 'premium' })
    assert.equal(no.status, 400)
    assert.equal((await a.get(`/api/events/${e.slug}`)).body.plan, 'basic')
  })

  test('รูปบนป้ายจำกัดตามแพ็ก และงานศพได้ 1 รูป', async () => {
    const photo = (id) => ({ id, src: PNG, x: 50, y: 50 })
    const basic = (await a.post('/api/events').send(wedding())).body
    assert.equal((await a.patch(`/api/events/${basic.slug}`).send({ photos: [photo('a1'), photo('a2')] })).status, 400)
    assert.equal((await a.patch(`/api/events/${basic.slug}`).send({ photos: [photo('a1')] })).status, 200)

    const funeral = (await a.post('/api/events').send(wedding({ type: 'funeral', plan: 'premium' }))).body
    const r = await a.patch(`/api/events/${funeral.slug}`).send({ photos: [photo('b1'), photo('b2')] })
    assert.equal(r.status, 400)
    assert.equal(r.body.details.limit, 1)
  })

  test('รูปที่ไม่ใช่รูปภาพถูกปฏิเสธ', async () => {
    const e = (await a.post('/api/events').send(wedding())).body
    const r = await a.patch(`/api/events/${e.slug}`).send({ photos: [{ id: 'x1', src: 'data:text/html;base64,PHNjcmlwdD4=', x: 0, y: 0 }] })
    assert.equal(r.status, 400)
  })
})

describe('แขกใส่ซอง', () => {
  let app, a
  before(async () => {
    ;({ app } = await setup())
    a = await signedIn(app)
  })

  test('งานที่ยังไม่จ่าย: แขกเห็นว่ายังไม่เปิด และใส่ซองไม่ได้', async () => {
    const e = (await a.post('/api/events').send(wedding())).body
    const pub = await request(app).get(`/api/public/events/${e.slug}`)
    assert.equal(pub.body.open, false)
    const r = await request(app).post(`/api/public/events/${e.slug}/gifts`).set('x-requested-with', 'chuayngan').send({ name: 'ก', amount: 100 })
    assert.equal(r.status, 409)
    assert.equal(r.body.error, 'event_not_open')
  })

  test('หน้าแขกไม่เปิดเผยสมุดซองหรือข้อมูลเจ้าภาพที่ไม่จำเป็น', async () => {
    const e = await paidEvent(a)
    const pub = (await request(app).get(`/api/public/events/${e.slug}`)).body
    assert.equal(pub.open, true)
    assert.equal(pub.promptpay, '0812345678')
    assert.deepEqual(Object.keys(pub).sort(), ['accountName', 'date', 'hosts', 'open', 'promptpay', 'signTheme', 'slug', 'title', 'type', 'venue'].filter((k) => k in pub).sort())
    assert.equal(pub.gifts, undefined)
    assert.equal(pub.plan, undefined)
  })

  test('มีแขกโอนแล้ว เปลี่ยนพร้อมเพย์หรือชื่อบัญชีไม่ได้', async () => {
    const e = await paidEvent(a)
    // Before any transfer the host may still fix a typo.
    assert.equal((await a.patch(`/api/events/${e.slug}`).send({ promptpay: '0899999999' })).status, 200)
    await a.post(`/api/events/${e.slug}/gifts`).send({ name: 'ซองกระดาษ', amount: 500 })
    assert.equal((await a.patch(`/api/events/${e.slug}`).send({ promptpay: '0811111111' })).status, 200)
    await request(app).post(`/api/public/events/${e.slug}/gifts`).set('x-requested-with', 'chuayngan').send({ name: 'ก', amount: 100 })
    for (const change of [{ promptpay: '0822222222' }, { accountName: 'คนอื่น' }]) {
      const r = await a.patch(`/api/events/${e.slug}`).send(change)
      assert.equal(r.status, 409)
      assert.equal(r.body.error, 'promptpay_locked')
    }
    assert.equal((await a.get(`/api/events/${e.slug}`)).body.promptpay, '0811111111')
    // Other details, and the same number again, still save.
    assert.equal((await a.patch(`/api/events/${e.slug}`).send({ title: 'ใหม่', promptpay: '081-111-1111' })).status, 200)
  })

  test('แขกใส่ซองพร้อมสลิป เจ้าภาพเห็นในสมุดและเปิดสลิปได้', async () => {
    const e = await paidEvent(a)
    const g = await request(app).post(`/api/public/events/${e.slug}/gifts`).set('x-requested-with', 'chuayngan')
      .send({ name: 'น้องบี', message: 'ยินดีด้วย', amount: 1000, slip: PNG })
    assert.equal(g.status, 201)
    const book = (await a.get(`/api/events/${e.slug}/gifts`)).body
    assert.equal(book.total, 1000)
    const row = book.gifts.find((x) => x.id === g.body.id)
    assert.equal(row.name, 'น้องบี')
    assert.equal(row.hasSlip, true)
    const slip = await a.get(`/api/events/${e.slug}/gifts/${g.body.id}/slip`)
    assert.equal(slip.status, 200)
    assert.equal(slip.headers['content-type'], 'image/png')
    assert.match(slip.headers['cache-control'], /no-store/)
    // Someone without the session gets nothing.
    assert.equal((await request(app).get(`/api/events/${e.slug}/gifts/${g.body.id}/slip`)).status, 401)
  })

  test('ยอดติดลบหรือไม่มีชื่อถูกปฏิเสธ', async () => {
    const e = await paidEvent(a)
    const post = (b) => request(app).post(`/api/public/events/${e.slug}/gifts`).set('x-requested-with', 'chuayngan').send(b)
    assert.equal((await post({ name: 'ก', amount: -5 })).status, 400)
    assert.equal((await post({ name: '', amount: 100 })).status, 400)
    assert.equal((await post({ name: 'ก', amount: 100.001 })).status, 400)
  })

  test('งานที่ไม่มีอยู่ได้ 404', async () => {
    assert.equal((await request(app).get('/api/public/events/nope-0000')).status, 404)
  })
})

describe('โควตาแขก', () => {
  let app, db, a
  before(async () => {
    ;({ app, db } = await setup())
    a = await signedIn(app)
  })

  test('ใกล้เต็มที่ 80%: แจ้งเตือน แต่ยังเห็นทุกชื่อ', async () => {
    const e = await paidEvent(a)
    await addTransfers(db, e.slug, 120)
    const book = (await a.get(`/api/events/${e.slug}/gifts`)).body
    assert.equal(book.quota.near, true)
    assert.equal(book.quota.over, false)
    assert.ok(book.gifts.every((g) => g.name))
  })

  test('เกินโควตา: ยอดรวมครบ แต่ชื่อที่เกินไม่ออกจาก server', async () => {
    const e = await paidEvent(a)
    await addTransfers(db, e.slug, 152)
    const book = (await a.get(`/api/events/${e.slug}/gifts`)).body
    assert.equal(book.total, 15200)
    assert.equal(book.quota.hidden, 2)
    const locked = book.gifts.filter((g) => g.locked)
    assert.equal(locked.length, 2)
    assert.ok(locked.every((g) => g.name === null && g.message === null))
    // The oldest 150 stay visible; the two newest are the hidden ones.
    assert.deepEqual(locked.map((g) => book.gifts.indexOf(g)), [150, 151])
    assert.equal((await a.get(`/api/events/${e.slug}/export.csv`)).status, 402)
  })

  test('ซองกระดาษไม่นับโควตา', async () => {
    const e = await paidEvent(a)
    await addTransfers(db, e.slug, 150)
    for (let i = 0; i < 5; i++) await a.post(`/api/events/${e.slug}/gifts`).send({ name: `ญาติ ${i}`, amount: 200 })
    const book = (await a.get(`/api/events/${e.slug}/gifts`)).body
    assert.equal(book.quota.used, 150)
    assert.equal(book.quota.over, false)
    assert.equal(book.gifts.length, 155)
  })

  test('อัปเกรดจ่ายแค่ส่วนต่าง แล้วชื่อทั้งหมดเปิด และส่งออกได้', async () => {
    const e = await paidEvent(a)
    await addTransfers(db, e.slug, 152)
    const up = await a.post(`/api/events/${e.slug}/upgrade`).send({ method: 'promptpay', plan: 'standard' })
    assert.equal(up.status, 201)
    assert.equal(up.body.amount, 291)
    assert.equal(up.body.status, 'paid')
    const book = (await a.get(`/api/events/${e.slug}/gifts`)).body
    assert.equal(book.quota.plan, 'standard')
    assert.equal(book.quota.hidden, 0)
    const csv = await a.get(`/api/events/${e.slug}/export.csv`)
    assert.equal(csv.status, 200)
    assert.match(csv.headers['content-type'], /text\/csv/)
    assert.equal(csv.text.split('\r\n').length, 153)
  })

  test('ลดแพ็กหรืออัปเกรดก่อนจ่ายไม่ได้', async () => {
    const e = await paidEvent(a, { plan: 'standard' })
    assert.equal((await a.post(`/api/events/${e.slug}/upgrade`).send({ method: 'promptpay', plan: 'basic' })).status, 400)
    const unpaid = (await a.post('/api/events').send(wedding())).body
    assert.equal((await a.post(`/api/events/${unpaid.slug}/upgrade`).send({ method: 'promptpay', plan: 'premium' })).status, 409)
  })

  test('แพ็กฟรี: เปิดรับซองทันที เห็นชื่อ 10 คนแรก อัปเกรดจ่ายเต็มราคา', async () => {
    const e = (await a.post('/api/events').send(wedding({ plan: 'free' }))).body
    assert.equal(e.paid, true)
    assert.equal((await request(app).get(`/api/public/events/${e.slug}`)).body.open, true)
    assert.equal((await a.post(`/api/events/${e.slug}/checkout`).send({ method: 'promptpay' })).status, 409)
    assert.equal((await a.patch(`/api/events/${e.slug}`).send({ photos: [{ id: 'p1', src: 'data:image/jpeg;base64,AAAA', x: 50, y: 50 }] })).status, 400)

    await addTransfers(db, e.slug, 12)
    const book = (await a.get(`/api/events/${e.slug}/gifts`)).body
    assert.equal(book.total, 1200)
    assert.equal(book.quota.near, true)
    assert.equal(book.quota.hidden, 2)
    assert.equal((await a.get(`/api/events/${e.slug}/export.csv`)).status, 402)

    const up = await a.post(`/api/events/${e.slug}/upgrade`).send({ method: 'promptpay', plan: 'basic' })
    assert.equal(up.status, 201)
    assert.equal(up.body.amount, 299)
    assert.equal((await a.get(`/api/events/${e.slug}/gifts`)).body.quota.hidden, 0)
    // "free" is never something you pay for.
    assert.equal((await a.post(`/api/events/${e.slug}/upgrade`).send({ method: 'promptpay', plan: 'free' })).status, 400)
  })

  test('ลบซองได้เฉพาะในงานของตัวเอง', async () => {
    const e = await paidEvent(a)
    const g = (await a.post(`/api/events/${e.slug}/gifts`).send({ name: 'ลบ', amount: 1 })).body
    const b = await otherHost(db, app)
    assert.equal((await b.delete(`/api/events/${e.slug}/gifts/${g.id}`)).status, 404)
    assert.equal((await a.delete(`/api/events/${e.slug}/gifts/${g.id}`)).status, 200)
    assert.equal((await a.delete(`/api/events/${e.slug}/gifts/${g.id}`)).status, 404)
  })
})

describe('แขกเยอะในงานเดียว', () => {
  test('แขกหลายคนใช้ Wi-Fi เดียวกันใส่ซองได้ แต่เครื่องเดียวส่งรัว ๆ ถูกชะลอ', async () => {
    const { app } = await setup({}, { rateLimit: true })
    const a = await signedIn(app)
    const e = await paidEvent(a)
    const send = (dev) => request(app).post(`/api/public/events/${e.slug}/gifts`)
      .set('x-requested-with', 'chuayngan').set('x-device', dev).send({ name: 'แขก', amount: 100 })
    // 40 phones behind one IP: all get in.
    for (let i = 0; i < 40; i++) assert.equal((await send(`phone-${String(i).padStart(4, '0')}`)).status, 201)
    // One phone: 10 go through, the 11th is slowed down.
    for (let i = 0; i < 10; i++) assert.equal((await send('spammer-0001')).status, 201)
    assert.equal((await send('spammer-0001')).status, 429)
  })

  test('สมุดซองที่ไม่เปลี่ยนตอบ 304 ไม่ส่งรายชื่อซ้ำ', async () => {
    const { app } = await setup()
    const a = await signedIn(app)
    const e = await paidEvent(a)
    const first = await a.get(`/api/events/${e.slug}/gifts`)
    assert.equal(first.status, 200)
    assert.match(first.headers['cache-control'], /no-cache/)
    const again = await a.raw.get(`/api/events/${e.slug}/gifts`).set('if-none-match', first.headers.etag)
    assert.equal(again.status, 304)
    await a.post(`/api/events/${e.slug}/gifts`).send({ name: 'ใหม่', amount: 1 })
    assert.equal((await a.raw.get(`/api/events/${e.slug}/gifts`).set('if-none-match', first.headers.etag)).status, 200)
  })
})

describe('แก้ไขและลบงาน', () => {
  let db, app, a
  before(async () => { ({ db, app } = await setup()); a = await signedIn(app) })

  test('แก้ชื่องานและวันที่ได้ แต่เปลี่ยนแพ็กเองไม่ได้', async () => {
    const e = await paidEvent(a)
    const u = await a.patch(`/api/events/${e.slug}`).send({ title: 'ชื่อใหม่', date: '2027-05-01' })
    assert.equal(u.status, 200)
    assert.equal(u.body.title, 'ชื่อใหม่')
    assert.equal(u.body.date, '2027-05-01')
    assert.equal((await a.patch(`/api/events/${e.slug}`).send({ title: '' })).status, 400)
    assert.equal((await a.patch(`/api/events/${e.slug}`).send({ plan: 'premium' })).status, 400)
  })

  test('ลบงาน: หายจากรายการและหน้าแขก ซองถูกลบ แต่ประวัติจ่ายเงินยังอยู่', async () => {
    const e = await paidEvent(a)
    await request(app).post(`/api/public/events/${e.slug}/gifts`).set('x-requested-with', 'chuayngan').send({ name: 'แขก', amount: 100 })
    const b = await otherHost(db, app)
    assert.equal((await b.delete(`/api/events/${e.slug}`)).status, 404)
    assert.equal((await a.delete(`/api/events/${e.slug}`)).status, 204)
    assert.ok(!(await a.get('/api/events')).body.some((x) => x.slug === e.slug))
    assert.equal((await a.get(`/api/events/${e.slug}`)).status, 404)
    assert.equal((await request(app).get(`/api/public/events/${e.slug}`)).status, 404)
    assert.equal((await db.query('select count(*)::int as n from gifts where event_slug = $1', [e.slug]))[0].n, 0)
    assert.ok((await db.query('select count(*)::int as n from payments where event_slug = $1', [e.slug]))[0].n > 0)
    assert.equal((await a.delete(`/api/events/${e.slug}`)).status, 404)
  })
})

describe('ชำระค่าบริการ (โหมดทดลอง)', () => {
  let app, a
  before(async () => {
    ;({ app } = await setup())
    a = await signedIn(app)
  })

  test('จ่ายแล้วงานเปิด และจ่ายซ้ำไม่ได้', async () => {
    const e = (await a.post('/api/events').send(wedding({ plan: 'standard' }))).body
    const p = await a.post(`/api/events/${e.slug}/checkout`).send({ method: 'promptpay' })
    assert.equal(p.body.amount, 590)
    assert.equal(p.body.status, 'paid')
    assert.equal((await a.get(`/api/events/${e.slug}`)).body.paid, true)
    assert.equal((await a.post(`/api/events/${e.slug}/checkout`).send({ method: 'promptpay' })).status, 409)
  })

  test('เปลี่ยนแพ็กตอนจ่ายได้ ราคาคิดจาก server', async () => {
    const e = (await a.post('/api/events').send(wedding())).body
    const p = await a.post(`/api/events/${e.slug}/checkout`).send({ method: 'promptpay', plan: 'premium', amount: 1 })
    assert.equal(p.body.amount, 990)
    assert.equal((await a.get(`/api/events/${e.slug}`)).body.plan, 'premium')
  })

  test('จ่ายบัตรต้องมี token จาก Omise.js', async () => {
    const e = (await a.post('/api/events').send(wedding())).body
    assert.equal((await a.post(`/api/events/${e.slug}/checkout`).send({ method: 'card' })).status, 400)
    assert.equal((await a.post(`/api/events/${e.slug}/checkout`).send({ method: 'card', token: '4242424242424242' })).status, 400)
  })
})

describe('ชำระค่าบริการ (Omise)', () => {
  let app, a, charges
  const fakeOmise = {
    async createCharge(form) {
      const c = { id: `chrg_test_${charges.size + 1}`, status: 'pending', metadata: { payment_id: form['metadata[payment_id]'] }, amount: Number(form.amount),
        source: { scannable_code: { image: { download_uri: 'https://omise.test/qr.png' } } } }
      charges.set(c.id, c)
      return c
    },
    async getCharge(id) {
      return charges.get(id) || { id, status: 'failed', metadata: {} }
    },
  }

  before(async () => {
    charges = new Map()
    ;({ app } = await setup({ paymentMode: 'omise' }, { omise: fakeOmise }))
    a = await signedIn(app)
  })

  test('ยังไม่มีคีย์ Omise: จ่ายไม่ได้ ได้ 503 และไม่สร้างรายการค้าง', async () => {
    const { app: noKey, db } = await setup({ paymentMode: 'omise', omise: { secretKey: '', publicKey: '' } }, { omise: fakeOmise })
    const b = await signedIn(noKey)
    const e = (await b.post('/api/events').send(wedding())).body
    const r = await b.post(`/api/events/${e.slug}/checkout`).send({ method: 'promptpay' })
    assert.equal(r.status, 503)
    assert.equal(r.body.error, 'payments_not_ready')
    assert.equal((await db.query('select count(*)::int as n from payments'))[0].n, 0)
  })

  test('พร้อมเพย์: ได้ QR สถานะรอ แล้วเปิดงานหลัง Omise ยืนยัน', async () => {
    const e = (await a.post('/api/events').send(wedding())).body
    const p = (await a.post(`/api/events/${e.slug}/checkout`).send({ method: 'promptpay' })).body
    assert.equal(p.status, 'pending')
    assert.equal(p.qr, 'https://omise.test/qr.png')
    const charge = [...charges.values()].at(-1)
    assert.equal(charge.amount, 29900) // satang
    assert.equal((await a.get(`/api/events/${e.slug}`)).body.paid, false)

    charge.status = 'successful'
    const poll = (await a.get(`/api/events/${e.slug}/payments/${p.id}`)).body
    assert.equal(poll.status, 'paid')
    assert.equal((await a.get(`/api/events/${e.slug}`)).body.paid, true)
  })

  test('webhook ปลอมเปิดงานไม่ได้ เพราะเราถาม Omise เอง', async () => {
    const e = (await a.post('/api/events').send(wedding())).body
    await a.post(`/api/events/${e.slug}/checkout`).send({ method: 'promptpay' })
    const charge = [...charges.values()].at(-1)
    // Someone posts "it's paid", but Omise still says pending.
    const r = await request(app).post('/api/webhooks/omise').send({ key: 'charge.complete', data: { id: charge.id, status: 'successful' } })
    assert.equal(r.status, 200)
    assert.equal((await a.get(`/api/events/${e.slug}`)).body.paid, false)

    charge.status = 'successful'
    await request(app).post('/api/webhooks/omise').send({ key: 'charge.complete', data: { id: charge.id } })
    assert.equal((await a.get(`/api/events/${e.slug}`)).body.paid, true)
    // A repeat delivery changes nothing.
    await request(app).post('/api/webhooks/omise').send({ key: 'charge.complete', data: { id: charge.id } })
    assert.equal((await a.get(`/api/events/${e.slug}`)).body.paid, true)
  })
})

describe('ชำระค่าบริการ (โอนพร้อมเพย์ + ตรวจสลิป)', () => {
  let app, a, db, calls, next
  const slipConfig = { paymentMode: 'slip', slip: { branchId: 'b1', apiKey: 'k', promptpay: '0812345678', accountName: 'ช่วยงาน' } }
  // Stands in for SlipOK: returns what the test sets in `next`, or throws it.
  const fakeSlipok = {
    async verify(args) {
      calls.push(args)
      if (next instanceof Error) throw next
      return next
    },
  }
  const slip = PNG
  const toUs = { displayName: 'ช่วยงาน', proxy: { type: 'MSISDN', value: 'xxx-xxx-5678' } }
  const bankOk = (amount, transRef, receiver = toUs) => ({ success: true, transRef, amount, receiver })
  const pay = (e, body = { method: 'promptpay' }) => a.post(`/api/events/${e.slug}/checkout`).send(body)

  before(async () => {
    ;({ app, db } = await setup(slipConfig, { slipok: fakeSlipok }))
    a = await signedIn(app)
  })

  test('ยังไม่ได้ตั้ง SlipOK: จ่ายไม่ได้ ได้ 503', async () => {
    const { app: noKey } = await setup({ paymentMode: 'slip', slip: { branchId: '', apiKey: '', promptpay: '' } }, { slipok: fakeSlipok })
    const b = await signedIn(noKey)
    const e = (await b.post('/api/events').send(wedding())).body
    const r = await b.post(`/api/events/${e.slug}/checkout`).send({ method: 'promptpay' })
    assert.equal(r.status, 503)
    assert.equal(r.body.error, 'payments_not_ready')
  })

  test('ได้พร้อมเพย์ของเราและยอด แล้วสลิปถูกต้องเปิดงานทันที', async () => {
    calls = []
    const e = (await a.post('/api/events').send(wedding())).body
    const p = (await pay(e)).body
    assert.equal(p.status, 'pending')
    assert.equal(p.amount, 299)
    assert.deepEqual(p.payTo, { promptpay: '0812345678', accountName: 'ช่วยงาน' })
    assert.equal((await a.get(`/api/events/${e.slug}`)).body.paid, false)

    next = bankOk(299, 'TX-001')
    const r = await a.post(`/api/events/${e.slug}/payments/${p.id}/slip`).send({ slip })
    assert.equal(r.status, 200)
    assert.equal(r.body.status, 'paid')
    assert.equal(calls[0].amount, 299)
    assert.equal(calls[0].type, 'image/png')
    assert.ok(Buffer.isBuffer(calls[0].image))
    assert.equal((await a.get(`/api/events/${e.slug}`)).body.paid, true)
  })

  test('สลิปเดิมใช้ซ้ำกับอีกงานไม่ได้ แม้ SlipOK จะไม่จับ', async () => {
    const e = (await a.post('/api/events').send(wedding())).body
    const p = (await pay(e)).body
    next = bankOk(299, 'TX-001')
    const r = await a.post(`/api/events/${e.slug}/payments/${p.id}/slip`).send({ slip })
    assert.equal(r.status, 409)
    assert.equal(r.body.error, 'slip_used')
    assert.equal((await a.get(`/api/events/${e.slug}`)).body.paid, false)
  })

  test('ยอดในสลิปไม่ครบ หรือ SlipOK ปฏิเสธ: งานยังไม่เปิด', async () => {
    const e = (await a.post('/api/events').send(wedding())).body
    const p = (await pay(e)).body
    next = bankOk(29, 'TX-002')
    let r = await a.post(`/api/events/${e.slug}/payments/${p.id}/slip`).send({ slip })
    assert.equal(r.body.error, 'slip_wrong_amount')

    next = new HttpError(400, 'slip_wrong_receiver')
    r = await a.post(`/api/events/${e.slug}/payments/${p.id}/slip`).send({ slip })
    assert.equal(r.status, 400)
    assert.equal(r.body.error, 'slip_wrong_receiver')
    assert.equal((await a.get(`/api/events/${e.slug}`)).body.paid, false)

    // A real slip afterwards still works on the same payment.
    next = bankOk(299, 'TX-003')
    r = await a.post(`/api/events/${e.slug}/payments/${p.id}/slip`).send({ slip })
    assert.equal(r.body.status, 'paid')
  })

  test('สลิปที่โอนให้คนอื่นเปิดงานไม่ได้ แม้ SlipOK จะผ่าน', async () => {
    const e = (await a.post('/api/events').send(wedding())).body
    const p = (await pay(e)).body
    for (const receiver of [
      { displayName: 'คนอื่น', proxy: { type: 'MSISDN', value: 'xxx-xxx-9999' } },
      { displayName: 'คนอื่น' },
      null,
    ]) {
      next = bankOk(299, 'TX-OTHER', receiver)
      const r = await a.post(`/api/events/${e.slug}/payments/${p.id}/slip`).send({ slip })
      assert.equal(r.status, 400)
      assert.equal(r.body.error, 'slip_wrong_receiver')
    }
    assert.equal((await a.get(`/api/events/${e.slug}`)).body.paid, false)
    // The bank reference was not used up: the right slip still works.
    next = bankOk(299, 'TX-OTHER')
    assert.equal((await a.post(`/api/events/${e.slug}/payments/${p.id}/slip`).send({ slip })).body.status, 'paid')
  })

  test('ไฟล์ที่ไม่ใช่รูปถูกปฏิเสธก่อนถึง SlipOK', async () => {
    calls = []
    const e = (await a.post('/api/events').send(wedding())).body
    const p = (await pay(e)).body
    const r = await a.post(`/api/events/${e.slug}/payments/${p.id}/slip`).send({ slip: 'data:text/html;base64,PGgxPg==' })
    assert.equal(r.status, 400)
    assert.equal(calls.length, 0)
  })

  test('บัตรใช้ไม่ได้ในโหมดนี้ และกดจ่ายซ้ำปิดรายการเก่า', async () => {
    const e = (await a.post('/api/events').send(wedding())).body
    assert.equal((await pay(e, { method: 'card', token: 'tokn_x' })).body.error, 'method_not_available')
    const first = (await pay(e)).body
    const second = (await pay(e)).body
    const r = await a.post(`/api/events/${e.slug}/payments/${first.id}/slip`).send({ slip })
    assert.equal(r.body.error, 'payment_closed')
    next = bankOk(299, 'TX-004')
    assert.equal((await a.post(`/api/events/${e.slug}/payments/${second.id}/slip`).send({ slip })).body.status, 'paid')
  })

  test('อัปเกรดจ่ายแค่ส่วนต่างด้วยสลิป', async () => {
    const e = (await a.post('/api/events').send(wedding())).body
    next = bankOk(299, 'TX-005')
    await a.post(`/api/events/${e.slug}/payments/${(await pay(e)).body.id}/slip`).send({ slip })
    const u = (await a.post(`/api/events/${e.slug}/upgrade`).send({ method: 'promptpay', plan: 'standard' })).body
    assert.equal(u.amount, 291)
    next = bankOk(291, 'TX-006')
    assert.equal((await a.post(`/api/events/${e.slug}/payments/${u.id}/slip`).send({ slip })).body.status, 'paid')
    assert.equal((await a.get(`/api/events/${e.slug}`)).body.plan, 'standard')
  })

  test('เจ้าภาพอื่นส่งสลิปให้งานที่ไม่ใช่ของตัวเองไม่ได้', async () => {
    const e = (await a.post('/api/events').send(wedding())).body
    const p = (await pay(e)).body
    const other = await otherHost(db, app)
    assert.equal((await other.post(`/api/events/${e.slug}/payments/${p.id}/slip`).send({ slip })).status, 404)
  })
})

describe('SlipOK client', () => {
  const reply = (status, body) => async (url, init) => {
    reply.last = { url, init }
    return { ok: status < 400, status, json: async () => body }
  }
  const args = { image: Buffer.from('x'), type: 'image/png', amount: 299 }

  test('ส่งรูปพร้อมยอด เปิดตรวจบัญชีผู้รับ และใช้ key ใน header', async () => {
    const fetchImpl = reply(200, { success: true, data: { success: true, transRef: 'T1', amount: 299 } })
    const c = slipokClient({ branchId: 'B 1', apiKey: 'KEY', fetchImpl, log: silentLog })
    assert.equal((await c.verify(args)).transRef, 'T1')
    assert.equal(reply.last.url, 'https://api.slipok.com/api/line/apikey/B%201')
    assert.equal(reply.last.init.headers['x-authorization'], 'KEY')
    assert.equal(reply.last.init.body.get('amount'), '299')
    assert.equal(reply.last.init.body.get('log'), 'true')
  })

  test('แปลรหัสผิดพลาดของ SlipOK', async () => {
    for (const [code, error] of [[1012, 'slip_used'], [1013, 'slip_wrong_amount'], [1014, 'slip_wrong_receiver'], [1011, 'slip_invalid'], [1004, 'payments_not_ready']]) {
      const c = slipokClient({ branchId: 'b', apiKey: 'k', fetchImpl: reply(400, { code, message: 'x' }), log: silentLog })
      await assert.rejects(c.verify(args), (e) => e.code === error || e.error === error || e.message === error)
    }
  })
})

describe('เทียบบัญชีผู้รับในสลิป', () => {
  const us = { promptpay: '0812345678', accountName: 'นาย ภูดิส พลานุสนธิ์' }
  test('ตัวเลขที่ธนาคารโชว์ต้องตรงกับพร้อมเพย์เรา', () => {
    assert.equal(receiverMatches({ proxy: { value: 'xxx-xxx-5678' } }, us), true)
    assert.equal(receiverMatches({ proxy: { value: '081-234-5678' } }, us), true)
    assert.equal(receiverMatches({ proxy: { value: '+66812345678' } }, us), true)
    assert.equal(receiverMatches({ proxy: { value: 'xxx-xxx-5679' } }, us), false)
    assert.equal(receiverMatches({ proxy: { value: 'x-xxxx-xxxxx-56-78' } }, us), false) // longer than ours: a national ID
  })
  test('ไม่มีตัวเลขให้เทียบ: ใช้ชื่อจริงของเจ้าของบัญชี', () => {
    assert.equal(receiverMatches({ displayName: 'นาย ภูดิส พ' }, us), true)
    assert.equal(receiverMatches({ name: 'MR. BHUDIS P' }, { ...us, accountName: 'Bhudis Palanuson' }), true)
    assert.equal(receiverMatches({ displayName: 'นาย สมชาย ใจดี' }, us), false)
    assert.equal(receiverMatches(undefined, us), false)
    assert.equal(receiverMatches({ displayName: 'ภูดิส' }, { ...us, accountName: '' }), false)
  })
})

const silentLog = { error() {} }

test('production รับโหมดสลิป แต่ไม่รับโหมดทดลอง', () => {
  const base = { env: 'production', devLogin: false, databaseUrl: 'postgres://u:p@h/db', cookieSecure: true, line: { channelId: 'a', channelSecret: 'b' }, omise: {} }
  assert.deepEqual(checkConfig({ ...base, paymentMode: 'slip' }), [])
  assert.match(checkConfig({ ...base, paymentMode: 'demo' }).join(), /PAYMENT_MODE/)
})

describe('LINE Login', () => {
  let app, calls
  const fakeFetch = async (url, init) => {
    calls.push(url)
    if (url.endsWith('/token')) return new Response(JSON.stringify({ id_token: 'idt' }), { status: 200 })
    if (url.endsWith('/verify')) {
      const body = new URLSearchParams(init.body)
      return new Response(JSON.stringify({ sub: 'U123', name: 'คุณต้น', picture: 'https://line.test/p.jpg', nonce: body.get('nonce') }), { status: 200 })
    }
    return new Response('{}', { status: 404 })
  }

  before(async () => {
    calls = []
    ;({ app } = await setup({ devLogin: false }, { fetchImpl: fakeFetch }))
  })

  test('พาไป LINE แล้วกลับมาเข้าสู่ระบบ ไปหน้าที่ขอไว้', async () => {
    const a = request.agent(app)
    const start = await a.get('/auth/line?next=/host/events/abc')
    assert.equal(start.status, 302)
    const to = new URL(start.headers.location)
    assert.equal(to.host, 'access.line.me')
    assert.equal(to.searchParams.get('client_id'), 'line-id')
    const state = to.searchParams.get('state')

    const back = await a.get(`/auth/line/callback?code=c1&state=${state}`)
    assert.equal(back.status, 302)
    assert.equal(back.headers.location, 'http://web.test/host/events/abc')
    const me = await a.get('/api/me')
    assert.equal(me.status, 200)
    assert.equal(me.body.name, 'คุณต้น')
  })

  test('state ไม่ตรง ไม่เข้าสู่ระบบ', async () => {
    const a = request.agent(app)
    await a.get('/auth/line')
    const back = await a.get('/auth/line/callback?code=c1&state=forged')
    assert.equal(back.headers.location, 'http://web.test/login?error=line')
    assert.equal((await a.get('/api/me')).status, 401)
  })

  test('next ที่ชี้ออกนอกเว็บถูกเปลี่ยนเป็น /host', async () => {
    const a = request.agent(app)
    const start = await a.get('/auth/line?next=https://evil.test/x')
    const state = new URL(start.headers.location).searchParams.get('state')
    const back = await a.get(`/auth/line/callback?code=c1&state=${state}`)
    assert.equal(back.headers.location, 'http://web.test/host')
  })
})

describe('เสิร์ฟหน้าเว็บ', () => {
  let app
  before(async () => {
    const { mkdtemp, mkdir, writeFile } = await import('node:fs/promises')
    const { tmpdir } = await import('node:os')
    const { join } = await import('node:path')
    const dir = await mkdtemp(join(tmpdir(), 'cn-web-'))
    await mkdir(join(dir, 'assets'))
    await writeFile(join(dir, 'index.html'), '<!doctype html><div id="root"></div>')
    await writeFile(join(dir, 'assets', 'app-abc.js'), 'console.log(1)')
    ;({ app } = await setup({ staticDir: dir }))
  })

  test('ทุกหน้าของ React ได้ index.html ที่ไม่ cache', async () => {
    for (const p of ['/', '/host/events/x', '/e/abc']) {
      const r = await request(app).get(p)
      assert.equal(r.status, 200, p)
      assert.match(r.text, /id="root"/)
      assert.equal(r.headers['cache-control'], 'no-cache')
    }
  })

  test('ไฟล์ assets cache ได้นาน และมี CSP', async () => {
    const r = await request(app).get('/assets/app-abc.js')
    assert.match(r.headers['cache-control'], /immutable/)
    assert.match(r.headers['content-security-policy'], /script-src 'self' https:\/\/cdn\.omise\.co/)
  })

  test('API ที่ไม่มีอยู่ยังได้ 404 JSON ไม่ใช่หน้าเว็บ', async () => {
    const r = await request(app).get('/api/nope')
    assert.equal(r.status, 401) // host-only area: asks to sign in first
    const r2 = await request(app).get('/auth/nope')
    assert.equal(r2.status, 404)
    assert.equal(r2.body.error, 'not_found')
  })
})

describe('ตั้งค่า production', () => {
  test('ไม่ยอมเปิดถ้ายังเปิดทางลัดไว้', () => {
    const problems = checkConfig({ env: 'production', devLogin: true, paymentMode: 'demo', databaseUrl: 'file:./x', cookieSecure: false, line: {}, omise: {} })
    assert.deepEqual(problems.map((p) => p.split(' ')[0]), ['DEV_LOGIN', 'PAYMENT_MODE', 'DATABASE_URL', 'COOKIE_SECURE'])
  })

  test('ตั้งครบแล้วผ่าน', () => {
    const problems = checkConfig({ env: 'production', devLogin: false, paymentMode: 'omise', databaseUrl: 'postgres://u:p@h/db', cookieSecure: true, line: { channelId: 'a', channelSecret: 'b' }, omise: { secretKey: 'skey' } })
    assert.deepEqual(problems, [])
    // No Omise key yet: still starts, checkout says payments_not_ready.
    assert.deepEqual(checkConfig({ env: 'production', devLogin: false, paymentMode: 'omise', databaseUrl: 'postgres://u:p@h/db', cookieSecure: true, line: { channelId: 'a', channelSecret: 'b' }, omise: {} }), [])
  })
})

describe('ลบสลิปแขกตามกำหนด', () => {
  test('ลบเฉพาะรูปที่เกิน 90 วันจากวันงานและวันที่ส่งซอง ชื่อและยอดยังอยู่', async () => {
    const { app, db } = await setup()
    const a = await signedIn(app)
    // [days since the event, days since the envelope, slip still there afterwards]
    const cases = [[92, 92, false], [91, 91, false], [90, 90, true], [200, 1, true], [1, 200, true], [-30, 200, true]]
    const made = []
    for (const [event, gift, kept] of cases) {
      const e = await paidEvent(a)
      const id = (await request(app).post(`/api/public/events/${e.slug}/gifts`).set('x-requested-with', 'chuayngan').send({ name: 'น้องบี', amount: 100, slip: PNG })).body.id
      await db.query(`update events set date = (now() at time zone 'Asia/Bangkok')::date - $2::int where slug = $1`, [e.slug, event])
      await db.query(`update gifts set created_at = now() - make_interval(days => $2::int) where id = $1`, [id, gift])
      made.push({ e, id, kept })
    }
    assert.equal(await purgeOldSlips(db), 2)
    for (const { e, id, kept } of made) {
      const book = (await a.get(`/api/events/${e.slug}/gifts`)).body
      assert.equal(book.gifts[0].name, 'น้องบี')
      assert.equal(book.total, 100)
      assert.equal(book.gifts[0].hasSlip, kept)
      assert.equal((await a.get(`/api/events/${e.slug}/gifts/${id}/slip`)).status, kept ? 200 : 404)
    }
    assert.equal(await purgeOldSlips(db), 0)
  })
})

describe('ลบสมุดซองตามกำหนด', () => {
  test('ลบซองที่เกิน 1 ปีจากวันงานและวันที่ส่งซอง ทั้งโอนและซองกระดาษ งานและประวัติจ่ายเงินยังอยู่', async () => {
    const { app, db } = await setup()
    const a = await signedIn(app)
    // [event date, envelope date, still there afterwards], as SQL offsets from today in Thailand
    const cases = [
      ['1 year 1 day', '1 year 1 day', false], ['1 year', '1 year', true], ['3 years', '1 day', true],
      ['1 day', '3 years', true], ['3 years', '2 years', false],
    ]
    const made = []
    for (const [event, gift, kept] of cases) {
      const e = await paidEvent(a)
      await addTransfers(db, e.slug, 1)
      await a.post(`/api/events/${e.slug}/gifts`).send({ name: 'ลุงชัย', amount: 500 })
      await db.query(`update events set date = ((now() at time zone 'Asia/Bangkok')::date - $2::interval)::date where slug = $1`, [e.slug, event])
      await db.query(`update gifts set created_at = ((now() at time zone 'Asia/Bangkok')::date - $2::interval + interval '12 hours') at time zone 'Asia/Bangkok' where event_slug = $1`, [e.slug, gift])
      made.push({ e, kept })
    }
    assert.equal(await purgeOldGifts(db), 4)
    for (const { e, kept } of made) {
      const book = await a.get(`/api/events/${e.slug}/gifts`)
      assert.equal(book.status, 200)
      assert.equal(book.body.gifts.length, kept ? 2 : 0)
      assert.equal(book.body.total, kept ? 600 : 0)
      const [p] = await db.query('select count(*)::int as n from payments where event_slug = $1', [e.slug])
      assert.equal(p.n, 1)
    }
    assert.equal(await purgeOldGifts(db), 0)
  })

  test('ลบสมุดซองพลาด ยังลบสลิปต่อ และไม่ทำให้ server ล้ม', async () => {
    const ran = []
    const errors = []
    const done = new Promise((resolve) => {
      const db = { query: async (sql) => { ran.push(sql.split(' ')[0]); if (ran.length === 1) throw new Error('boom'); resolve(); return [] } }
      startRetention(db, { log: { log() {}, error: (...m) => errors.push(m) } })
    })
    await done
    assert.deepEqual(ran, ['delete', 'update'])
    assert.equal(errors.length, 1)
  })
})
