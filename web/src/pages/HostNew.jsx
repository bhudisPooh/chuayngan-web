import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import Layout from '../components/Layout.jsx'
import { EVENT_TYPES, PLANS } from '../lib/eventTypes.js'
import { createEvent } from '../lib/store.js'
import { baht } from '../lib/format.js'

export default function HostNew() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [form, setForm] = useState({
    type: 'wedding',
    title: '',
    hosts: '',
    date: '',
    venue: '',
    promptpay: '',
    accountName: '',
    plan: params.get('plan') || 'standard',
  })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const ppDigits = form.promptpay.replace(/[^0-9]/g, '')
  const ppValid = ppDigits.length === 10 || ppDigits.length === 13
  const valid = form.title.trim() && form.date && ppValid && form.accountName.trim()

  function submit(e) {
    e.preventDefault()
    if (!valid) return toast.error('กรอกข้อมูลที่จำเป็นให้ครบ')
    // TODO: charge the plan through Omise before the event goes live.
    const ev = createEvent({ ...form, promptpay: ppDigits, slugHint: form.type })
    toast.success('สร้างงานแล้ว')
    nav(`/host/events/${ev.slug}`)
  }

  return (
    <Layout>
      <form onSubmit={submit} className="mx-auto max-w-2xl space-y-6 px-4 py-10">
        <h1 className="text-2xl font-bold">สร้างงานใหม่</h1>

        <section className="card space-y-4 p-6">
          <h2 className="font-semibold">ประเภทงาน</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {Object.entries(EVENT_TYPES).map(([k, t]) => (
              <label key={k} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${form.type === k ? 'border-gold-500 bg-gold-50' : 'border-stone-200'}`}>
                <input type="radio" name="type" value={k} checked={form.type === k} onChange={set('type')} className="accent-gold-500" />
                <span className={`h-3 w-3 rounded-full ${t.accent}`} />
                {t.label}
              </label>
            ))}
          </div>
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="font-semibold">รายละเอียดงาน</h2>
          <div>
            <label className="label">ชื่องาน *</label>
            <input className="input" placeholder="เช่น งานแต่ง ต้น & ฝน" value={form.title} onChange={set('title')} />
          </div>
          <div>
            <label className="label">ชื่อเจ้าภาพ</label>
            <input className="input" value={form.hosts} onChange={set('hosts')} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">วันที่ *</label>
              <input type="date" className="input" value={form.date} onChange={set('date')} />
            </div>
            <div>
              <label className="label">สถานที่</label>
              <input className="input" value={form.venue} onChange={set('venue')} />
            </div>
          </div>
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="font-semibold">บัญชีรับเงินของเจ้าภาพ</h2>
          <p className="text-sm text-stone-500">แขกโอนเข้าพร้อมเพย์นี้โดยตรง ช่วยงานไม่ได้ถือเงิน</p>
          <div>
            <label className="label">พร้อมเพย์ (เบอร์มือถือ หรือเลขบัตรประชาชน) *</label>
            <input className="input" inputMode="numeric" value={form.promptpay} onChange={set('promptpay')} />
            {form.promptpay && !ppValid && <p className="mt-1 text-sm text-rose-600">ต้องเป็นเบอร์ 10 หลัก หรือเลข 13 หลัก</p>}
          </div>
          <div>
            <label className="label">ชื่อบัญชี (ให้แขกเห็นตอนโอน) *</label>
            <input className="input" value={form.accountName} onChange={set('accountName')} />
          </div>
        </section>

        <section className="card space-y-4 p-6">
          <h2 className="font-semibold">แพ็กเกจ</h2>
          <div className="grid gap-2 sm:grid-cols-3">
            {PLANS.map((p) => (
              <label key={p.id} className={`cursor-pointer rounded-xl border p-3 ${form.plan === p.id ? 'border-gold-500 bg-gold-50' : 'border-stone-200'}`}>
                <input type="radio" name="plan" value={p.id} checked={form.plan === p.id} onChange={set('plan')} className="sr-only" />
                <div className="font-semibold">{p.name}</div>
                <div className="text-lg font-bold">{baht(p.price)}</div>
                <div className="text-xs text-stone-500">{p.guests}</div>
              </label>
            ))}
          </div>
        </section>

        <button type="submit" className="btn-primary w-full text-lg" disabled={!valid}>สร้างงาน</button>
        <p className="text-center text-sm text-stone-400">ตอนนี้เป็นโหมดทดลอง ยังไม่เก็บเงินจริง</p>
      </form>
    </Layout>
  )
}
