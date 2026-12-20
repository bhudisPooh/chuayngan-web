import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import Layout from '../components/Layout.jsx'
import { getEvent, updateEvent } from '../lib/store.js'
import { EVENT_TYPES, planFor } from '../lib/eventTypes.js'
import { baht, thaiDate } from '../lib/format.js'
import NotFound from './NotFound.jsx'

// Card details are typed on the payment provider's own page, never here.
const METHODS = [
  { id: 'promptpay', name: 'พร้อมเพย์ QR', note: 'สแกนจ่ายจากแอปธนาคาร ยืนยันทันที' },
  { id: 'card', name: 'บัตรเครดิต / เดบิต', note: 'กรอกบัตรในหน้าของผู้ให้บริการรับชำระเงิน เราไม่เห็นเลขบัตร' },
]

// Pay the one-time service fee for an event before guests can use it.
export default function Checkout() {
  const { slug } = useParams()
  const nav = useNavigate()
  const [event] = useState(() => getEvent(slug))
  const [method, setMethod] = useState('promptpay')
  const [busy, setBusy] = useState(false)
  if (!event) return <NotFound />
  const plan = planFor(event)
  const t = EVENT_TYPES[event.type] || EVENT_TYPES.other

  if (event.paid !== false) {
    return (
      <Layout>
        <div className="mx-auto max-w-xl px-[max(5vw,16px)] py-16 text-center">
          <h1 className="font-display text-3xl font-normal">งานนี้ชำระค่าบริการแล้ว</h1>
          <Link to={`/host/events/${slug}`} className="btn-primary mt-6 no-underline">ไปที่สมุดซอง</Link>
        </div>
      </Layout>
    )
  }

  function pay() {
    // TODO: create an Omise charge (PromptPay source or hosted card page) and mark
    // the event paid from the webhook, not from the browser.
    setBusy(true)
    setTimeout(() => {
      updateEvent(slug, { paid: true, paidAt: Date.now(), paidMethod: method })
      toast.success('ชำระค่าบริการแล้ว เปิดรับซองได้เลย')
      nav(`/host/events/${slug}`)
    }, 600)
  }

  return (
    <Layout>
      <div className="mx-auto grid max-w-[960px] gap-6 px-[max(5vw,16px)] py-10 md:grid-cols-[1fr_340px]">
        <div>
          <h1 className="font-display text-4xl font-normal">ชำระค่าบริการ</h1>
          <p className="mt-1 text-muted">จ่ายครั้งเดียวต่องาน หลังจ่ายแล้วแขกสแกนป้ายใส่ซองได้ทันที</p>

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
            <div className="flex justify-between gap-4"><dt className="text-muted">แพ็ก</dt><dd>{plan.name} · {plan.guests}</dd></div>
          </dl>
          <div className="mt-5 flex items-baseline justify-between border-t-[1.5px] border-line pt-4">
            <span className="font-semibold">รวม</span>
            <span className="font-display text-[34px] leading-none">{baht(plan.price)}</span>
          </div>
          <p className="mt-1 text-right text-xs text-muted">ไม่หักจากยอดซอง ไม่มีค่ารายเดือน</p>
          <button type="button" className="btn-primary mt-5 min-h-[56px] w-full text-lg" onClick={pay} disabled={busy}>
            {busy ? 'กำลังชำระ…' : `จ่าย ${baht(plan.price)}`}
          </button>
          <p className="mt-2 text-center text-xs text-muted">โหมดทดลอง ยังไม่เก็บเงินจริง</p>
          <Link to={`/host/events/${slug}`} className="mt-3 block text-center text-sm text-muted underline underline-offset-2">ไว้จ่ายทีหลัง</Link>
        </aside>
      </div>
    </Layout>
  )
}
