import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import Layout from '../components/Layout.jsx'
import { EVENT_TYPES, PLANS, SIGN_THEMES, isFree } from '../lib/eventTypes.js'
import { api, errorText } from '../lib/api.js'
import { baht } from '../lib/format.js'

const field = 'min-h-[50px] w-full rounded-[14px] border-[1.5px] border-line bg-surface px-4 outline-none focus:border-ink'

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
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const chosen = PLANS.find((p) => p.id === form.plan) || PLANS.find((p) => p.id === 'standard')
  const ppDigits = form.promptpay.replace(/[^0-9]/g, '')
  const ppValid = ppDigits.length === 10 || ppDigits.length === 13
  const valid = form.title.trim() && form.date && ppValid && form.accountName.trim()

  async function submit(e) {
    e.preventDefault()
    if (!valid) return toast.error('กรอกข้อมูลที่จำเป็นให้ครบ')
    if (busy) return
    setBusy(true)
    try {
      // A paid plan stays closed to guests until the fee is paid on the checkout page;
      // a free one opens at once.
      const ev = await api.createEvent({ ...form, promptpay: ppDigits })
      if (ev.paid) {
        toast.success('เปิดรับซองแล้ว')
        nav(`/host/events/${ev.slug}`)
      } else {
        toast.success('บันทึกงานแล้ว เหลือชำระค่าบริการ')
        nav(`/host/events/${ev.slug}/checkout`)
      }
    } catch (err) {
      toast.error(errorText(err))
      setBusy(false)
    }
  }

  return (
    <Layout>
      <form onSubmit={submit} className="mx-auto max-w-2xl space-y-6 px-[max(5vw,16px)] py-10">
        <div>
          <h1 className="font-display text-4xl font-normal">สร้างงานใหม่</h1>
          <p className="mt-1 text-muted">ใช้เวลาไม่ถึง 2 นาที เสร็จแล้วได้ลิงก์และป้าย QR ทันที</p>
        </div>

        <fieldset className="card space-y-4 p-6">
          <legend className="sr-only">ประเภทงาน</legend>
          <h2 className="font-display text-xl font-normal">ประเภทงาน</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {Object.entries(EVENT_TYPES).map(([k, t]) => {
              const th = SIGN_THEMES.find((s) => s.id === t.theme)
              const on = form.type === k
              return (
                <label key={k} className={`flex cursor-pointer items-center gap-3 rounded-[14px] border-2 p-3.5 ${on ? 'border-ink bg-sand' : 'border-line'}`}>
                  <input type="radio" name="type" value={k} checked={on} onChange={set('type')} className="sr-only" />
                  <span className="h-5 w-5 flex-none rounded-full" style={{ background: th.flap }} aria-hidden="true" />
                  <span className={on ? 'font-semibold' : ''}>{t.label}</span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <section className="card space-y-4 p-6">
          <h2 className="font-display text-xl font-normal">รายละเอียดงาน</h2>
          <div>
            <label className="label" htmlFor="n-title">ชื่องาน *</label>
            <input id="n-title" className={field} placeholder="เช่น งานแต่ง ต้น & ฝน" value={form.title} onChange={set('title')} />
          </div>
          <div>
            <label className="label" htmlFor="n-hosts">ชื่อที่โชว์บนป้าย</label>
            <input id="n-hosts" className={field} placeholder="เช่น ต้น & ฝน" value={form.hosts} onChange={set('hosts')} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="n-date">วันที่ *</label>
              <input id="n-date" type="date" className={field} value={form.date} onChange={set('date')} />
            </div>
            <div>
              <label className="label" htmlFor="n-venue">สถานที่</label>
              <input id="n-venue" className={field} value={form.venue} onChange={set('venue')} />
            </div>
          </div>
        </section>

        <section className="card space-y-4 p-6">
          <div>
            <h2 className="font-display text-xl font-normal">บัญชีรับเงินของเจ้าภาพ</h2>
            <p className="hint">แขกโอนเข้าพร้อมเพย์นี้โดยตรง ช่วยงานไม่ได้ถือเงิน</p>
          </div>
          <div>
            <label className="label" htmlFor="n-pp">พร้อมเพย์ (เบอร์มือถือ หรือเลขบัตรประชาชน) *</label>
            <input id="n-pp" className={field} inputMode="numeric" value={form.promptpay} onChange={set('promptpay')} aria-invalid={!!form.promptpay && !ppValid} />
            {form.promptpay && !ppValid && <p className="mt-1 text-sm text-clay-dark">ต้องเป็นเบอร์ 10 หลัก หรือเลข 13 หลัก</p>}
          </div>
          <div>
            <label className="label" htmlFor="n-acc">ชื่อบัญชี (ให้แขกเห็นตอนโอน) *</label>
            <input id="n-acc" className={field} value={form.accountName} onChange={set('accountName')} />
          </div>
        </section>

        <fieldset className="card space-y-4 p-6">
          <legend className="sr-only">แพ็กเกจ</legend>
          <h2 className="font-display text-xl font-normal">แพ็กเกจ</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PLANS.map((p) => {
              const on = form.plan === p.id
              return (
                <label key={p.id} className={`cursor-pointer rounded-[14px] border-2 p-3.5 ${on ? 'border-clay bg-surface' : 'border-line'}`}>
                  <input type="radio" name="plan" value={p.id} checked={on} onChange={set('plan')} className="sr-only" />
                  <div className="font-semibold">{p.name}</div>
                  <div className="font-display text-2xl">{baht(p.price)}</div>
                  <div className="text-xs text-muted">{p.guests}</div>
                </label>
              )
            })}
          </div>
        </fieldset>

        <button type="submit" className="btn-primary min-h-[56px] w-full text-lg" disabled={!valid || busy}>
          {busy ? 'กำลังบันทึก…' : isFree(chosen) ? 'สร้างงาน เปิดรับซองเลย' : 'สร้างงาน ไปชำระค่าบริการ'}
        </button>
        <p className="text-center text-sm text-muted">
          {isFree(chosen) ? `ไม่มีค่าใช้จ่าย เห็นชื่อแขก ${chosen.quota} คนแรก อัปเกรดทีหลังได้` : `จ่ายครั้งเดียว ${baht(chosen.price)} ไม่หักจากยอดซอง`}
        </p>
      </form>
    </Layout>
  )
}
