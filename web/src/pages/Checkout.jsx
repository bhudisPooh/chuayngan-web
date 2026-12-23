import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { QRCodeSVG } from 'qrcode.react'
import Layout from '../components/Layout.jsx'
import { pageState } from '../components/PageState.jsx'
import { EVENT_TYPES, PLANS, planFor } from '../lib/eventTypes.js'
import { baht, thaiDate } from '../lib/format.js'
import { api, errorText } from '../lib/api.js'
import { useLoad } from '../lib/useLoad.js'
import { promptpayPayload, maskPromptpay } from '../lib/promptpay.js'
import { shrinkPhoto } from '../lib/image.js'
import { CONTACT } from './Legal.jsx'

// Card details are typed in Omise's own form, never in our page.
const METHODS = [
  { id: 'promptpay', name: 'พร้อมเพย์ QR', note: 'สแกนจ่ายจากแอปธนาคาร ยืนยันทันที' },
  { id: 'card', name: 'บัตรเครดิต / เดบิต', note: 'กรอกบัตรในหน้าต่างของผู้ให้บริการรับชำระเงิน เราไม่เห็นเลขบัตร' },
]
// Slip mode: PromptPay straight to our account, the slip is checked with the bank.
const SLIP_METHODS = [
  { id: 'promptpay', name: 'พร้อมเพย์ QR', note: 'สแกนจ่ายจากแอปธนาคาร แล้วแนบสลิป ระบบตรวจกับธนาคารให้ทันที' },
]

// QR to our PromptPay with the amount set, then the host attaches the slip.
function SlipPay({ slug, payment, amount, onPaid, onCancel }) {
  const [slip, setSlip] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function pick(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    try {
      setSlip({ url: await shrinkPhoto(file, 1600, 0.9), name: file.name })
    } catch {
      setError('ไฟล์นี้ไม่ใช่รูปภาพ')
    }
  }

  async function send() {
    setBusy(true)
    setError('')
    try {
      const p = await api.paySlip(slug, payment.id, slip.url)
      if (p.status === 'paid') return onPaid()
    } catch (err) {
      setError(errorText(err))
    }
    setBusy(false)
  }

  const to = payment.payTo
  return (
    <section className="card mt-6 p-6" aria-live="polite">
      <ol className="mx-auto grid max-w-[340px] gap-7">
        <li className="text-center">
          <h2 className="font-display text-xl font-semibold">1 · สแกนจ่าย</h2>
          <div className="mx-auto mt-3 w-fit rounded-xl border border-line bg-white p-3">
            <QRCodeSVG value={promptpayPayload(to.promptpay, amount)} size={196} level="M" fgColor="#2A2024" aria-label={`QR พร้อมเพย์ ${baht(amount)}`} role="img" />
          </div>
          <p className="mt-3 font-display font-semibold text-3xl text-maroon">{baht(amount)}</p>
          <p className="mt-1 text-sm text-muted">{to.accountName || 'ช่วยงาน'} · พร้อมเพย์ {maskPromptpay(to.promptpay)}</p>
          {/* A brand name is not what the bank app shows, so only a person's name can be checked. */}
          {to.accountName && !to.accountName.includes('ช่วยงาน') && (
            <p className="mt-3 rounded-[10px] bg-sand px-3.5 py-3 text-left text-sm leading-relaxed">
              ช่วยงานดำเนินการโดยบุคคลธรรมดา ชื่อผู้รับในแอปธนาคารต้องเป็น <b>{to.accountName}</b> (บางธนาคารย่อนามสกุล) ถ้าไม่ใช่ อย่าโอน แล้วทัก LINE{' '}
              <a href={CONTACT.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">{CONTACT.id}</a>
            </p>
          )}
        </li>
        <li>
          <h2 className="text-center font-display text-xl font-semibold">2 · แนบสลิป</h2>
          {slip ? (
            <div className="mt-3 flex items-center gap-3 rounded-[10px] border-[1.5px] border-line p-3">
              <img src={slip.url} alt="สลิปที่แนบ" className="h-24 w-[72px] flex-none rounded-lg border border-line object-cover" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px]">{slip.name}</div>
                <label className="mt-1 inline-block cursor-pointer text-sm text-muted underline underline-offset-2">
                  เปลี่ยนรูป<input type="file" accept="image/*" className="sr-only" onChange={pick} />
                </label>
              </div>
            </div>
          ) : (
            <label className="mt-3 flex min-h-[132px] cursor-pointer flex-col items-center justify-center rounded-[10px] border-2 border-dashed border-line p-4 text-center hover:border-muted has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-maroon">
              <span className="font-semibold">เลือกรูปสลิป</span>
              <span className="mt-1 text-sm text-muted">ภาพหน้าจอจากแอปธนาคารก็ได้</span>
              <input type="file" accept="image/*" className="sr-only" onChange={pick} />
            </label>
          )}
          {error && <p role="alert" className="mt-3 rounded-xl bg-maroon/10 px-3 py-2 text-sm text-maroon-dark">{error}</p>}
          <button type="button" className="btn-primary mt-4 min-h-[52px] w-full" disabled={!slip || busy} onClick={send}>
            {busy ? 'กำลังตรวจกับธนาคาร…' : 'ตรวจสลิปและเปิดใช้งาน'}
          </button>
        </li>
      </ol>
      <p className="mt-5 text-center text-sm text-muted">เงินเข้าบัญชีช่วยงานโดยตรง ระบบเช็คยอดและบัญชีผู้รับกับธนาคาร ใช้สลิปซ้ำไม่ได้</p>
      <button type="button" className="mx-auto mt-3 block text-sm text-muted underline underline-offset-2" onClick={onCancel}>ยกเลิก</button>
    </section>
  )
}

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
    if (!pending?.id || pending.payTo) return // slip payments settle when the slip is sent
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
  const demo = options.payments === 'demo'
  const slipMode = options.payments === 'slip'
  const methods = slipMode ? SLIP_METHODS : METHODS

  const done = isUpgrade ? (!event.paid || amount <= 0) : event.paid
  if (done && !pending) {
    return (
      <Layout>
        <div className="mx-auto max-w-xl px-[max(5vw,16px)] py-16 text-center">
          <h1 className="font-display text-3xl font-semibold">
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
      setPending(p) // PromptPay: show the QR (and in slip mode, the slip upload)
    } catch (e) {
      if (e.message !== 'closed') toast.error(e.message === 'failed' ? 'ชำระเงินไม่สำเร็จ ลองใหม่อีกครั้ง' : errorText(e))
      setBusy(false)
    }
  }

  return (
    <Layout>
      <div className="mx-auto grid max-w-[960px] gap-6 px-[max(5vw,16px)] py-10 md:grid-cols-[1fr_340px]">
        <div>
          <h1 className="font-display text-4xl font-semibold">{isUpgrade ? 'อัปเกรดแพ็กเกจ' : 'ชำระค่าบริการ'}</h1>
          <p className="mt-1 text-muted">
            {isUpgrade
              ? `จ่ายแค่ส่วนต่างจากแพ็ก${current.name} แล้วเห็นรายชื่อแขกครบทุกคน`
              : 'จ่ายครั้งเดียวต่องาน หลังจ่ายแล้วแขกสแกนป้ายใส่ซองได้ทันที'}
          </p>

          {pending?.payTo ? (
            <SlipPay slug={slug} payment={pending} amount={pending.amount ?? amount}
              onPaid={() => {
                toast.success(isUpgrade ? `อัปเกรดเป็นแพ็ก${plan.name}แล้ว เห็นรายชื่อครบทุกคน` : 'ชำระค่าบริการแล้ว เปิดรับซองได้เลย')
                nav(`/host/events/${slug}`)
              }}
              onCancel={() => { setPending(null); setBusy(false) }} />
          ) : pending?.qr ? (
            <section className="card mt-6 p-6 text-center" aria-live="polite">
              <h2 className="font-display text-xl font-semibold">สแกนจ่ายด้วยพร้อมเพย์</h2>
              <img src={pending.qr} alt={`QR พร้อมเพย์ ${baht(amount)}`} className="mx-auto mt-4 h-[240px] w-[240px] rounded-xl border border-line bg-white p-2" />
              <p className="mt-3 font-display font-semibold text-3xl text-maroon">{baht(amount)}</p>
              <p className="mt-2 text-sm text-muted">จ่ายแล้วหน้านี้จะไปต่อเอง ไม่ต้องกดอะไร</p>
              <button type="button" className="mt-4 text-sm text-muted underline underline-offset-2" onClick={() => { setPending(null); setBusy(false) }}>เปลี่ยนวิธีจ่าย</button>
            </section>
          ) : pending ? (
            <section className="card mt-6 p-6 text-center" aria-live="polite">
              <h2 className="font-display text-xl font-semibold">กำลังยืนยันการชำระเงิน…</h2>
              <p className="mt-2 text-sm text-muted">รอสักครู่ หน้านี้จะไปต่อเองเมื่อธนาคารยืนยัน</p>
            </section>
          ) : (
            <fieldset className="card mt-6 space-y-2.5 p-6">
              <legend className="sr-only">วิธีชำระเงิน</legend>
              <h2 className="font-display text-xl font-semibold">วิธีชำระเงิน</h2>
              {methods.map((m) => {
                const on = method === m.id
                return (
                  <label key={m.id} className={`flex cursor-pointer items-start gap-3 rounded-[10px] border-2 p-4 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-maroon ${on ? 'border-ink bg-surface' : 'border-line hover:border-muted'}`}>
                    <input type="radio" name="method" value={m.id} checked={on} onChange={() => setMethod(m.id)} className="sr-only" />
                    <span aria-hidden="true" className={`mt-1 flex h-5 w-5 flex-none items-center justify-center rounded-full border-2 ${on ? 'border-maroon' : 'border-line'}`}>
                      {on && <span className="h-2.5 w-2.5 rounded-full bg-maroon" />}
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
          <h2 className="font-display text-xl font-semibold">สรุปคำสั่งซื้อ</h2>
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
            <span className="font-display font-semibold text-[34px] leading-none">{baht(amount)}</span>
          </div>
          <p className="mt-1 text-right text-xs text-muted">ไม่หักจากยอดซอง ไม่มีค่ารายเดือน</p>
          {pending?.payTo ? (
            <p className="mt-5 rounded-xl bg-cream px-4 py-3 text-center text-sm">สแกนจ่ายแล้วแนบสลิป งานเปิดทันทีที่ธนาคารยืนยัน</p>
          ) : (
            <button type="button" className="btn-primary mt-5 min-h-[56px] w-full text-lg" onClick={pay} disabled={busy || Boolean(pending)}>
              {busy || pending ? 'กำลังชำระ…' : `จ่าย ${baht(amount)}`}
            </button>
          )}
          {demo && <p className="mt-2 text-center text-xs text-muted">โหมดทดลอง ยังไม่เก็บเงินจริง</p>}
          <Link to={`/host/events/${slug}`} className="mt-3 block text-center text-sm text-muted underline underline-offset-2">ไว้จ่ายทีหลัง</Link>
        </aside>
      </div>
    </Layout>
  )
}
