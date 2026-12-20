import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { ImageUp, CheckCircle2, ArrowLeft } from 'lucide-react'
import toast from 'react-hot-toast'
import { getEvent, addGift } from '../lib/store.js'
import { EVENT_TYPES } from '../lib/eventTypes.js'
import { promptpayPayload, maskPromptpay } from '../lib/promptpay.js'
import { baht, thaiDate } from '../lib/format.js'
import { EnvelopeMark } from '../components/Logo.jsx'
import NotFound from './NotFound.jsx'

const QUICK_AMOUNTS = [100, 300, 500, 1000, 2000]

// Guest flow, mobile first and large type: 1 name+message → 2 pay → 3 slip → done.
export default function GuestPage() {
  const { slug } = useParams()
  const event = useMemo(() => getEvent(slug), [slug])
  const [step, setStep] = useState(1)
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [amount, setAmount] = useState('')
  const [slip, setSlip] = useState(null)

  if (!event) return <NotFound />
  const t = EVENT_TYPES[event.type] || EVENT_TYPES.other
  const amt = Number(amount) || 0
  const payload = promptpayPayload(event.promptpay, amt)

  function onSlip(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('กรุณาเลือกรูปสลิป')
    setSlip(URL.createObjectURL(file))
  }

  function submit() {
    // TODO: send slip to the API for verification instead of trusting the typed amount.
    addGift(event.slug, { name: name.trim(), message: message.trim(), amount: amt, method: 'transfer' })
    setStep(4)
  }

  return (
    <div className="min-h-screen bg-paper">
      <div className={`h-2 ${t.accent}`} />
      <div className="mx-auto max-w-md px-5 pb-12 pt-8">
        <header className="mb-6 text-center">
          <span className={`inline-block rounded-full border px-3 py-1 text-sm ${t.soft}`}>{t.short}</span>
          <h1 className="mt-3 text-2xl font-bold">{event.title}</h1>
          <p className="mt-1 text-stone-500">
            {thaiDate(event.date)}{event.venue ? ` · ${event.venue}` : ''}
          </p>
        </header>

        {step < 4 && <Progress step={step} />}

        {step === 1 && (
          <section className="card space-y-5 p-5">
            <div>
              <label className="label" htmlFor="name">ชื่อของคุณ</label>
              <input id="name" className="input" placeholder="เช่น ป้าแดง (ข้างบ้าน)" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="msg">{t.blessingHint} (ไม่บังคับ)</label>
              <textarea id="msg" rows={3} className="input" value={message} onChange={(e) => setMessage(e.target.value)} />
            </div>
            <button className="btn-primary w-full text-lg" disabled={!name.trim()} onClick={() => setStep(2)}>
              ถัดไป
            </button>
          </section>
        )}

        {step === 2 && (
          <section className="card space-y-5 p-5">
            <div>
              <label className="label" htmlFor="amt">จำนวนเงิน (บาท)</label>
              <input id="amt" inputMode="numeric" className="input text-2xl font-semibold" placeholder="0" value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ''))} />
              <div className="mt-3 flex flex-wrap gap-2">
                {QUICK_AMOUNTS.map((a) => (
                  <button key={a} type="button" onClick={() => setAmount(String(a))}
                    className={`rounded-full border px-4 py-2 ${amt === a ? 'border-gold-500 bg-gold-50 text-gold-600' : 'border-stone-300 bg-white'}`}>
                    {a.toLocaleString('th-TH')}
                  </button>
                ))}
              </div>
            </div>
            {amt > 0 && payload && (
              <div className="rounded-2xl border border-stone-200 bg-white p-4 text-center">
                <p className="mb-3 text-sm text-stone-500">สแกนด้วยแอปธนาคาร หรือแคปหน้าจอไปสแกน</p>
                <div className="mx-auto inline-block rounded-xl bg-white p-3 shadow-inner">
                  <QRCodeSVG value={payload} size={220} level="M" />
                </div>
                <p className="mt-3 text-xl font-bold">{baht(amt)}</p>
                <p className="text-sm text-stone-500">
                  เข้าบัญชี {event.accountName} · พร้อมเพย์ {maskPromptpay(event.promptpay)}
                </p>
              </div>
            )}
            <div className="flex gap-3">
              <button className="btn-ghost" onClick={() => setStep(1)}><ArrowLeft className="h-5 w-5" /></button>
              <button className="btn-primary flex-1 text-lg" disabled={amt <= 0} onClick={() => setStep(3)}>โอนแล้ว ถัดไป</button>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="card space-y-5 p-5">
            <p className="text-stone-600">แนบสลิปเพื่อยืนยันกับเจ้าภาพ</p>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50 p-6 text-stone-500 hover:border-gold-400">
              {slip ? (
                <img src={slip} alt="สลิป" className="max-h-72 rounded-lg" />
              ) : (
                <>
                  <ImageUp className="h-10 w-10" />
                  <span className="text-lg">แตะเพื่อเลือกรูปสลิป</span>
                </>
              )}
              <input type="file" accept="image/*" className="hidden" onChange={onSlip} />
            </label>
            <div className="flex gap-3">
              <button className="btn-ghost" onClick={() => setStep(2)}><ArrowLeft className="h-5 w-5" /></button>
              <button className="btn-primary flex-1 text-lg" disabled={!slip} onClick={submit}>ส่งซอง</button>
            </div>
          </section>
        )}

        {step === 4 && (
          <section className="card p-8 text-center">
            <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />
            <h2 className="mt-4 text-2xl font-bold">{t.thanks}</h2>
            <p className="mt-2 text-stone-600">คุณ{name} · {baht(amt)}</p>
            <p className="mt-1 text-sm text-stone-400">เจ้าภาพได้รับรายชื่อของคุณแล้ว</p>
          </section>
        )}

        <footer className="mt-10 flex items-center justify-center gap-2 text-sm text-stone-400">
          <EnvelopeMark className="h-5 w-5" /> ให้บริการโดย ช่วยงาน
        </footer>
      </div>
    </div>
  )
}

function Progress({ step }) {
  const labels = ['ชื่อ', 'โอน', 'สลิป']
  return (
    <ol className="mb-5 flex items-center justify-center gap-2 text-sm">
      {labels.map((l, i) => (
        <li key={l} className="flex items-center gap-2">
          <span className={`flex h-7 w-7 items-center justify-center rounded-full font-semibold ${i + 1 <= step ? 'bg-gold-500 text-white' : 'bg-stone-200 text-stone-500'}`}>
            {i + 1}
          </span>
          <span className={i + 1 === step ? 'font-semibold' : 'text-stone-400'}>{l}</span>
          {i < labels.length - 1 && <span className="mx-1 h-px w-6 bg-stone-300" />}
        </li>
      ))}
    </ol>
  )
}
