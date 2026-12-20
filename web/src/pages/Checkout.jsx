import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import Layout from '../components/Layout.jsx'
import { pageState } from '../components/PageState.jsx'
import { EVENT_TYPES, PLANS, planFor } from '../lib/eventTypes.js'
import { baht, thaiDate } from '../lib/format.js'
import { api, errorText } from '../lib/api.js'
import { useLoad } from '../lib/useLoad.js'

// Card details are typed in Omise's own form, never in our page.
const METHODS = [
  { id: 'promptpay', name: 'พร้อมเพย์ QR', note: 'สแกนจ่ายจากแอปธนาคาร ยืนยันทันที' },
  { id: 'card', name: 'บัตรเครดิต / เดบิต', note: 'กรอกบัตรในหน้าต่างของผู้ให้บริการรับชำระเงิน เราไม่เห็นเลขบัตร' },
]

// Omise's hosted card form. Loaded only when someone pays by card.
function omiseCardToken({ publicKey, amount, label }) {
  return new Promise((resolve, reject) => {
    const open = () => {
      window.OmiseCard.configure({ publicKey })
      window.OmiseCard.open({
        amount: amount * 100, currency: 'THB', defaultPaymentMethod: 'credit_card', frameLabel: 'ช่วยงาน', submitLabel: label,
        onCreateTokenSuccess: (token) => (String(token).startsWith('tokn_') ? resolve(token) : reject(new Error('not a card token'))),
        onFormClosed: () => reject(new Error('closed')),
      })
    }
    if (window.OmiseCard) return open()
    const s = document.createElement('script')
    s.src = 'https://cdn.omise.co/omise.js'
    s.onload = open
    s.onerror = () => reject(new Error('omise.js failed to load'))
    document.head.appendChild(s)
  })
}

// Pay the one-time fee for an event, or the difference for an upgrade (?upgrade=plan).
export default function Checkout() {
  const { slug } = useParams()
  const [params] = useSearchParams()
  const nav = useNavigate()
  const load = useLoad(async () => {
    const [event, options] = await Promise.all([api.event(slug), api.options()])
    return { event, options }
  }, [slug])
  const [method, setMethod] = useState('promptpay')
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState(params.get('payment') ? { id: params.get('payment') } : null)

  // While a payment waits (PromptPay QR, or back from 3-D Secure), ask the server until it settles.
  useEffect(() => {
    if (!pending?.id) return
    let live = true
    const tick = async () => {
      try {
        const p = await api.payment(slug, pending.id)
        if (!live) return
        if (p.status === 'paid') {
          toast.success('ชำระเงินแล้ว')
          nav(`/host/events/${slug}`, { replace: true })
        } else if (p.status === 'failed') {
          toast.error('ชำระเงินไม่สำเร็จ ลองใหม่อีกครั้ง')
          setPending(null)
          setBusy(false)
        }
      } catch {
        // network blip: try again on the next tick
      }
    }
    tick()
    const id = setInterval(tick, 3000)
    return () => { live = false; clearInterval(id) }
  }, [pending?.id, slug, nav])

  const wait = pageState(load)
  if (wait) return wait
  const { event, options } = load.data
  const t = EVENT_TYPES[event.type] || EVENT_TYPES.other
  const current = planFor(event)
  const target = params.get('upgrade') ? PLANS.find((p) => p.id === params.get('upgrade')) : null
  const isUpgrade = Boolean(target)
  const plan = target || current
  const amount = isUpgrade ? plan.price - current.price : plan.price
  const demo = options.payments !== 'omise'

  const done = isUpgrade ? (!event.paid || amount <= 0) : event.paid
  if (done && !pending) {
    return (
      <Layout>
        <div className="mx-auto max-w-xl px-[max(5vw,16px)] py-16 text-center">
          <h1 className="font-display text-3xl font-normal">
            {isUpgrade ? (event.paid ? `งานนี้ใช้แพ็ก${current.name}อยู่แล้ว` : 'ชำระค่าแพ็กก่อน แล้วค่อยอัปเกรด') : 'งานนี้ชำระค่าบริการแล้ว'}
          </h1>
          <Link to={isUpgrade && !event.paid ? `/host/events/${slug}/checkout` : `/host/events/${slug}`} className="btn-primary mt-6 no-underline">
            {isUpgrade && !event.paid ? 'ไปชำระค่าบริการ' : 'ไปที่สมุดซอง'}
          </Link>
        </div>
      </Layout>
    )
  }

  async function pay() {
    setBusy(true)
    try {
      const body = { method, plan: plan.id }
      if (method === 'card' && !demo) {
        body.token = await omiseCardToken({ publicKey: options.omisePublicKey, amount, label: `จ่าย ${baht(amount)}` })
      }
      const p = isUpgrade ? await api.upgrade(slug, body) : await api.checkout(slug, body)
      if (p.status === 'paid') {
        toast.success(isUpgrade ? `อัปเกรดเป็นแพ็ก${plan.name}แล้ว เห็นรายชื่อครบทุกคน` : 'ชำระค่าบริการแล้ว เปิดรับซองได้เลย')
        return nav(`/host/events/${slug}`)
      }
      if (p.status === 'failed') throw new Error('failed')
      if (p.authorizeUri) return window.location.assign(p.authorizeUri) // 3-D Secure, comes back with ?payment=
      setPending(p) // PromptPay: show the QR and wait
    } catch (e) {
      if (e.message !== 'closed') toast.error(e.message === 'failed' ? 'ชำระเงินไม่สำเร็จ ลองใหม่อีกครั้ง' : errorText(e))
      setBusy(false)
    }
  }

  return (
    <Layout>
      <div className="mx-auto grid max-w-[960px] gap-6 px-[max(5vw,16px)] py-10 md:grid-cols-[1fr_340px]">
        <div>
          <h1 className="font-display text-4xl font-normal">{isUpgrade ? 'อัปเกรดแพ็กเกจ' : 'ชำระค่าบริการ'}</h1>
          <p className="mt-1 text-muted">
            {isUpgrade
              ? `จ่ายแค่ส่วนต่างจากแพ็ก${current.name} แล้วเห็นรายชื่อแขกครบทุกคน`
              : 'จ่ายครั้งเดียวต่องาน หลังจ่ายแล้วแขกสแกนป้ายใส่ซองได้ทันที'}
          </p>

          {pending?.qr ? (
            <section className="card mt-6 p-6 text-center" aria-live="polite">
              <h2 className="font-display text-xl font-normal">สแกนจ่ายด้วยพร้อมเพย์</h2>
              <img src={pending.qr} alt={`QR พร้อมเพย์ ${baht(amount)}`} className="mx-auto mt-4 h-[240px] w-[240px] rounded-xl border border-line bg-white p-2" />
              <p className="mt-3 font-display text-3xl text-clay">{baht(amount)}</p>
              <p className="mt-2 text-sm text-muted">จ่ายแล้วหน้านี้จะไปต่อเอง ไม่ต้องกดอะไร</p>
              <button type="button" className="mt-4 text-sm text-muted underline underline-offset-2" onClick={() => { setPending(null); setBusy(false) }}>เปลี่ยนวิธีจ่าย</button>
            </section>
          ) : pending ? (
            <section className="card mt-6 p-6 text-center" aria-live="polite">
              <h2 className="font-display text-xl font-normal">กำลังยืนยันการชำระเงิน…</h2>
              <p className="mt-2 text-sm text-muted">รอสักครู่ หน้านี้จะไปต่อเองเมื่อธนาคารยืนยัน</p>
            </section>
          ) : (
            <fieldset className="card mt-6 space-y-2.5 p-6">
              <legend className="sr-only">วิธีชำระเงิน</legend>
              <h2 className="font-display text-xl font-normal">วิธีชำระเงิน</h2>
              {METHODS.map((m) => {
                const on = method === m.id
                return (
                  <label key={m.id} className={`flex cursor-pointer items-start gap-3 rounded-[14px] border-2 p-4 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-clay ${on ? 'border-ink bg-surface' : 'border-line hover:border-muted'}`}>
                    <input type="radio" name="method" value={m.id} checked={on} onChange={() => setMethod(m.id)} className="sr-only" />
                    <span aria-hidden="true" className={`mt-1 flex h-5 w-5 flex-none items-center justify-center rounded-full border-2 ${on ? 'border-clay' : 'border-line'}`}>
                      {on && <span className="h-2.5 w-2.5 rounded-full bg-clay" />}
                    </span>
                    <span>
                      <span className="block font-semibold">{m.name}</span>
                      <span className="block text-sm text-muted">{m.note}</span>
                    </span>
                  </label>
                )
              })}
            </fieldset>
          )}
          <p className="mt-4 text-sm text-muted">
            ยังไม่มีซองเข้า ขอคืนค่าบริการได้เต็มจำนวน ดู<Link to="/terms" className="underline underline-offset-2">เงื่อนไขการใช้บริการ</Link>
          </p>
        </div>

        <aside className="card h-fit p-6 md:sticky md:top-6">
          <h2 className="font-display text-xl font-normal">สรุปคำสั่งซื้อ</h2>
          <dl className="mt-4 space-y-2.5 text-[15px]">
            <div className="flex justify-between gap-4"><dt className="text-muted">งาน</dt><dd className="text-right font-semibold">{event.title}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">ประเภท</dt><dd>{t.short}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">วันที่</dt><dd>{thaiDate(event.date)}</dd></div>
            {isUpgrade ? (
              <>
                <div className="flex justify-between gap-4"><dt className="text-muted">แพ็กเดิม</dt><dd>{current.name} · {baht(current.price)}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted">แพ็กใหม่</dt><dd>{plan.name} · {plan.guests}</dd></div>
              </>
            ) : (
              <div className="flex justify-between gap-4"><dt className="text-muted">แพ็ก</dt><dd>{plan.name} · {plan.guests}</dd></div>
            )}
          </dl>
          <div className="mt-5 flex items-baseline justify-between border-t-[1.5px] border-line pt-4">
            <span className="font-semibold">{isUpgrade ? 'ส่วนต่าง' : 'รวม'}</span>
            <span className="font-display text-[34px] leading-none">{baht(amount)}</span>
          </div>
          <p className="mt-1 text-right text-xs text-muted">ไม่หักจากยอดซอง ไม่มีค่ารายเดือน</p>
          <button type="button" className="btn-primary mt-5 min-h-[56px] w-full text-lg" onClick={pay} disabled={busy || Boolean(pending)}>
            {busy || pending ? 'กำลังชำระ…' : `จ่าย ${baht(amount)}`}
          </button>
          {demo && <p className="mt-2 text-center text-xs text-muted">โหมดทดลอง ยังไม่เก็บเงินจริง</p>}
          <Link to={`/host/events/${slug}`} className="mt-3 block text-center text-sm text-muted underline underline-offset-2">ไว้จ่ายทีหลัง</Link>
        </aside>
      </div>
    </Layout>
  )
}
