import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import Layout from '../components/Layout.jsx'
import FitPreview from '../components/FitPreview.jsx'
import { SignSheet } from '../components/SignSheet.jsx'
import { EVENT_TYPES, PLANS, isFree, themeFor } from '../lib/eventTypes.js'
import { api, errorText } from '../lib/api.js'
import { baht } from '../lib/format.js'

const field = 'min-h-[52px] w-full rounded-[10px] border-[1.5px] border-line bg-cream px-4 text-[17px] outline-none transition-colors placeholder:text-[#9A8D91] focus:border-ink focus:bg-surface'
const today = () => new Date().toISOString().slice(0, 10)

// Shows "0812345678" as "081-234-5678" and a 13-digit ID in its usual groups.
function ppPretty(d) {
  if (d.length <= 10) return d.replace(/^(\d{3})(\d{0,3})(\d{0,4}).*/, (_, a, b, c) => [a, b, c].filter(Boolean).join('-'))
  return d.replace(/^(\d)(\d{0,4})(\d{0,5})(\d{0,2})(\d{0,1}).*/, (_, ...g) => g.slice(0, 5).filter(Boolean).join('-'))
}

// Small envelope in the type's own colour, so each choice reads at a glance.
function MiniEnvelope({ color, on }) {
  return (
    <svg width="46" height="34" viewBox="0 0 46 34" aria-hidden="true" className="flex-none">
      <rect x="1" y="1" width="44" height="32" rx="4" fill="#FFFFFF" stroke={on ? color : '#E6DFE0'} strokeWidth="1.5" />
      <path d="M2 3 23 19.5 44 3" fill="none" stroke={color} strokeWidth="1.5" />
      <path d="M5 1h36a4 4 0 0 1 3 1.4L23 19 2 2.4A4 4 0 0 1 5 1z" fill={color} />
      <circle cx="23" cy="19" r="4.2" fill="#DDBB7A" stroke="#FFFFFF" strokeWidth="1.2" />
    </svg>
  )
}

// Numbered section; the badge turns into a check once the section is filled in.
function Step({ n, title, sub, done, children, as: Tag = 'section' }) {
  return (
    <Tag className="card relative min-w-0 p-5 sm:p-7">
      {Tag === 'fieldset' && <legend className="sr-only">{title}</legend>}
      <div className="mb-5 flex items-start gap-3.5">
        <span aria-hidden="true"
          className={`mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-full text-[15px] font-bold transition-colors ${done ? 'bg-sage text-surface' : 'bg-sand text-maroon'}`}>
          {done ? (
            <svg width="15" height="15" viewBox="0 0 15 15"><path d="M3 7.8 6.2 11 12 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          ) : n}
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-[22px] font-semibold leading-tight">{title}</h2>
          {sub && <p className="hint mt-1">{sub}</p>}
        </div>
      </div>
      {children}
    </Tag>
  )
}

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
    plan: PLANS.some((p) => p.id === params.get('plan')) ? params.get('plan') : 'standard',
  })
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const chosen = PLANS.find((p) => p.id === form.plan) || PLANS.find((p) => p.id === 'standard')
  const ppDigits = form.promptpay.replace(/[^0-9]/g, '')
  const ppValid = ppDigits.length === 10 || ppDigits.length === 13
  const detailsDone = !!(form.title.trim() && form.date)
  const moneyDone = ppValid && !!form.accountName.trim()
  const valid = detailsDone && moneyDone
  const t = EVENT_TYPES[form.type] || EVENT_TYPES.other

  // What the printed sign will look like, redrawn as the host types.
  const preview = {
    event: { title: form.title.trim() || 'ชื่องานของคุณ', hosts: form.hosts.trim(), date: form.date || today() },
    t,
    theme: themeFor({ type: form.type }),
    guestUrl: `${window.location.origin}/e/preview`,
    photos: [],
  }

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

  const doneCount = [true, detailsDone, moneyDone, true].filter(Boolean).length
  const submitLabel = busy ? 'กำลังบันทึก…' : isFree(chosen) ? 'สร้างงาน เปิดรับซองเลย' : 'สร้างงาน ไปชำระค่าบริการ'
  const summary = isFree(chosen)
    ? `ไม่มีค่าใช้จ่าย เห็นชื่อแขก ${chosen.quota} คนแรก อัปเกรดทีหลังได้`
    : `จ่ายครั้งเดียว ${baht(chosen.price)} ไม่หักจากยอดซอง`

  return (
    <Layout>
      <div className="relative overflow-x-clip">
        {/* Soft backdrop: a wide envelope flap behind the page title. */}
        <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[260px] w-full" viewBox="0 0 1440 260" preserveAspectRatio="none">
          <path d="M0 0h1440v70L720 250 0 70z" fill="#F4EFF0" />
          <path d="M0 70 720 250 1440 70" fill="none" stroke="#E6DFE0" strokeWidth="1.5" />
        </svg>

        <form onSubmit={submit}
          className="relative mx-auto grid max-w-[1180px] gap-8 px-[max(5vw,16px)] pb-16 pt-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
          <div className="min-w-0 space-y-5">
            <header className="pb-3">
              <p className="text-[15px] font-semibold tracking-wide text-maroon-dark">สร้างงานใหม่ · ใช้เวลาไม่ถึง 2 นาที</p>
              <h1 className="mt-1.5 font-display text-[clamp(32px,4.4vw,46px)] font-semibold leading-[1.15]">เปิดหน้ารับซองของงานคุณ</h1>
              <p className="mt-2 max-w-[520px] text-[17px] text-muted">กรอกครบแล้วได้ลิงก์และป้าย QR ทันที แขกโอนเข้าพร้อมเพย์ของคุณโดยตรง</p>
              <div className="mt-5 flex items-center gap-3">
                <div className="flex flex-1 gap-1.5 sm:max-w-[320px]" aria-hidden="true">
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i < doneCount ? 'bg-maroon' : 'bg-line'}`} />
                  ))}
                </div>
                <span className="text-sm text-muted">กรอกแล้ว {doneCount}/4</span>
              </div>
            </header>

            <Step as="fieldset" n={1} title="ประเภทงาน" sub="ป้ายและคำบนหน้าแขกจะเปลี่ยนตามงาน" done>
              <div className="grid grid-cols-2 gap-2.5">
                {Object.entries(EVENT_TYPES).map(([k, et]) => {
                  const on = form.type === k
                  const color = themeFor({ type: k }).flap
                  return (
                    <label key={k}
                      className={`flex cursor-pointer flex-col items-start gap-2 rounded-[12px] border-2 px-3.5 py-3 sm:flex-row sm:items-center sm:gap-3.5 transition-[border-color,background-color,box-shadow] ${on ? 'bg-surface shadow-[0_8px_20px_rgba(42,32,36,.08)]' : 'border-line bg-cream hover:border-[#CFC3C6]'}`}
                      style={on ? { borderColor: color } : undefined}>
                      <input type="radio" name="type" value={k} checked={on} onChange={set('type')} className="sr-only" />
                      <MiniEnvelope color={color} on={on} />
                      <span className="min-w-0">
                        <span className={`block leading-snug ${on ? 'font-bold' : 'font-semibold'}`}>{et.short}</span>
                        <span className="block truncate text-[13px] text-muted">{et.ribbon}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </Step>

            <Step n={2} title="รายละเอียดงาน" sub="ชื่อบนป้ายใช้ชื่อสั้น ๆ ที่แขกจำได้" done={detailsDone}>
              <div className="space-y-4">
                <div>
                  <label className="label" htmlFor="n-title">ชื่องาน <span className="text-maroon-dark">*</span></label>
                  <input id="n-title" className={field} placeholder="เช่น งานแต่ง ต้น & ฝน" value={form.title} onChange={set('title')} autoComplete="off" />
                </div>
                <div>
                  <label className="label" htmlFor="n-hosts">ชื่อที่โชว์บนป้าย</label>
                  <input id="n-hosts" className={field} placeholder="เช่น ต้น & ฝน" value={form.hosts} onChange={set('hosts')} autoComplete="off" />
                  <p className="hint mt-1.5">ว่างไว้ได้ ป้ายจะใช้ชื่องานแทน</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="n-date">วันที่ <span className="text-maroon-dark">*</span></label>
                    <input id="n-date" type="date" className={field} value={form.date} onChange={set('date')} />
                  </div>
                  <div>
                    <label className="label" htmlFor="n-venue">สถานที่</label>
                    <input id="n-venue" className={field} placeholder="เช่น โรงแรม หรือบ้าน" value={form.venue} onChange={set('venue')} />
                  </div>
                </div>
              </div>
            </Step>

            <Step n={3} title="บัญชีรับเงิน" sub="แขกโอนเข้าพร้อมเพย์นี้โดยตรง ช่วยงานไม่ได้แตะเงินของคุณ" done={moneyDone}>
              <div className="space-y-4">
                <div>
                  <label className="label" htmlFor="n-pp">พร้อมเพย์ <span className="text-maroon-dark">*</span></label>
                  <div className="relative">
                    <span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 rounded-md bg-[#1D3E6E] px-1.5 py-0.5 text-[11px] font-bold tracking-wide text-white">PromptPay</span>
                    <input id="n-pp" className={`${field} pl-[104px] tabular-nums tracking-wide`} inputMode="numeric" autoComplete="off"
                      placeholder="เบอร์มือถือ หรือเลขบัตร"
                      value={ppPretty(ppDigits)} onChange={(e) => setForm({ ...form, promptpay: e.target.value.replace(/[^0-9]/g, '').slice(0, 13) })}
                      aria-invalid={!!ppDigits && !ppValid} aria-describedby="n-pp-hint" />
                  </div>
                  <p id="n-pp-hint" className={`mt-1.5 text-sm ${ppDigits && !ppValid ? 'text-maroon-dark' : ppValid ? 'text-sage-dark' : 'text-muted'}`}>
                    {ppDigits && !ppValid ? 'ต้องเป็นเบอร์ 10 หลัก หรือเลขบัตร 13 หลัก' : ppValid ? 'รูปแบบถูกต้อง' : 'เบอร์ 10 หลัก หรือเลขบัตร 13 หลักที่ผูกพร้อมเพย์ไว้'}
                  </p>
                </div>
                <div>
                  <label className="label" htmlFor="n-acc">ชื่อบัญชี <span className="text-maroon-dark">*</span></label>
                  <input id="n-acc" className={field} placeholder="ชื่อ-นามสกุล ตามบัญชีธนาคาร" value={form.accountName} onChange={set('accountName')} />
                  <p className="hint mt-1.5">แขกเห็นชื่อนี้ก่อนกดโอน เพื่อมั่นใจว่าเงินเข้าถูกคน</p>
                </div>
              </div>
            </Step>

            <Step as="fieldset" n={4} title="แพ็กเกจ" sub="จ่ายครั้งเดียวต่องาน อัปเกรดทีหลังจ่ายแค่ส่วนต่าง" done>
              <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-4">
                {PLANS.map((p) => {
                  const on = form.plan === p.id
                  return (
                    <label key={p.id}
                      className={`relative flex cursor-pointer flex-col rounded-[12px] border-2 px-3.5 pb-3.5 pt-4 transition-[border-color,background-color,box-shadow] ${on ? 'border-maroon bg-surface shadow-[0_8px_20px_rgba(106,20,35,.14)]' : 'border-line bg-cream hover:border-[#CFC3C6]'}`}>
                      <input type="radio" name="plan" value={p.id} checked={on} onChange={set('plan')} className="sr-only" />
                      {p.id === 'standard' && (
                        <span className="absolute -top-2.5 left-3 rounded-full bg-maroon px-2 py-0.5 text-[11px] font-bold text-surface">แนะนำ</span>
                      )}
                      <span className="flex items-center justify-between gap-2">
                        <span className={`text-[15px] ${on ? 'font-bold' : 'font-semibold'}`}>{p.name}</span>
                        <span aria-hidden="true" className={`flex h-[18px] w-[18px] flex-none items-center justify-center rounded-full border-2 ${on ? 'border-maroon' : 'border-line'}`}>
                          {on && <span className="h-2 w-2 rounded-full bg-maroon" />}
                        </span>
                      </span>
                      <span className="mt-1 font-display font-semibold text-[26px] leading-tight">{isFree(p) ? 'ฟรี' : baht(p.price)}</span>
                      <span className="mt-0.5 text-[13px] leading-snug text-muted">{p.guests}</span>
                    </label>
                  )
                })}
              </div>
              {form.type === 'funeral' && <p className="hint mt-3">งานศพใส่รูปบนป้ายได้ 1 รูป เท่ากันทุกแพ็กที่มีค่าบริการ</p>}
            </Step>

            {/* Phones and tablets: the button sits under the form. */}
            <div className="space-y-2.5 pt-1 lg:hidden">
              <button type="submit" className="btn-primary min-h-[58px] w-full text-lg" disabled={!valid || busy}>{submitLabel}</button>
              <p className="text-center text-sm text-muted">{summary}</p>
            </div>
          </div>

          {/* Desktop: live sign preview and the summary stay in view while filling in. */}
          <aside className="hidden lg:block">
            <div className="sticky top-6 space-y-5">
              <div className="rounded-[12px] bg-sand p-6">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm font-semibold">ตัวอย่างป้ายของคุณ</span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-dark">
                    <span aria-hidden="true" className="cn-live h-1.5 w-1.5 rounded-full bg-sage-dark" />เปลี่ยนตามที่กรอก
                  </span>
                </div>
                <div className="mx-auto w-[230px] overflow-hidden rounded-[6px]" aria-hidden="true">
                  <FitPreview width={560} height={794}><SignSheet {...preview} /></FitPreview>
                </div>
                <p className="hint mt-4 text-center">พิมพ์ได้ 5 ขนาด 6 ธีม ใส่รูปได้ตามแพ็ก</p>
              </div>

              <div className="card p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[15px] text-muted">แพ็ก{chosen.name}</span>
                  <span className="font-display font-semibold text-[28px] leading-none">{isFree(chosen) ? 'ฟรี' : baht(chosen.price)}</span>
                </div>
                <p className="hint mt-1.5">{summary}</p>
                <button type="submit" className="btn-primary mt-4 min-h-[54px] w-full text-[17px]" disabled={!valid || busy}>{submitLabel}</button>
                {!valid && (
                  <p className="mt-2.5 text-center text-[13px] text-muted">
                    {!detailsDone ? 'เหลือกรอกชื่องานและวันที่' : 'เหลือกรอกพร้อมเพย์และชื่อบัญชี'}
                  </p>
                )}
              </div>
            </div>
          </aside>
        </form>
      </div>
    </Layout>
  )
}
