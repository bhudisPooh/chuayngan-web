import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import toast from 'react-hot-toast'
import { getEvent, updateEvent } from '../lib/store.js'
import { EVENT_TYPES, SIGN_THEMES, themeFor } from '../lib/eventTypes.js'
import { thaiDate } from '../lib/format.js'
import FlapHeader, { TopDecor } from '../components/FlapHeader.jsx'
import { Wordmark } from '../components/Logo.jsx'
import NotFound from './NotFound.jsx'

const DECOR_NAMES = { jasmine: 'พวงมะลิ', lotus: 'ดอกบัว', dots: 'จุดเรียบ' }

// Printable A5 table sign. The QR opens the guest page, not a fixed PromptPay amount.
export default function SignPage() {
  const { slug } = useParams()
  const [event, setEvent] = useState(() => getEvent(slug))
  if (!event) return <NotFound />
  const t = EVENT_TYPES[event.type] || EVENT_TYPES.other
  const theme = themeFor(event)
  const guestUrl = `${window.location.origin}/e/${event.slug}`

  function pick(id) {
    setEvent(updateEvent(slug, { signTheme: id }))
  }

  return (
    <div className="min-h-screen bg-sand print:bg-white">
      <div className="no-print border-b-[1.5px] border-line bg-cream">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center justify-between gap-3 px-[max(5vw,16px)] py-3">
          <Link to={`/host/events/${slug}`} className="btn-ghost min-h-[44px] no-underline">‹ กลับไปสมุดซอง</Link>
          <button type="button" className="btn-primary min-h-[44px]" onClick={() => window.print()}>พิมพ์ป้าย (A5)</button>
        </div>
      </div>

      <div className="mx-auto flex max-w-[1100px] flex-wrap items-start justify-center gap-10 px-[max(5vw,16px)] py-10 print:block print:p-0">
        <fieldset className="no-print card w-full max-w-[340px] p-6">
          <legend className="sr-only">ธีมป้าย</legend>
          <h1 className="font-display text-2xl font-normal">ธีมป้าย</h1>
          <p className="hint mt-1">เลือกแล้วบันทึกให้ทันที หน้าแขกจะใช้สีเดียวกัน</p>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            {SIGN_THEMES.map((s) => {
              const on = s.id === theme.id
              return (
                <label key={s.id} className={`cursor-pointer rounded-[14px] border-2 p-2.5 ${on ? 'border-ink bg-surface' : 'border-line hover:border-muted'}`}>
                  <input type="radio" name="theme" value={s.id} checked={on} onChange={() => { pick(s.id); toast.success(`เปลี่ยนเป็นธีม${s.name}`) }} className="sr-only" />
                  <svg viewBox="0 0 120 64" className="block w-full rounded-lg" aria-hidden="true">
                    <rect width="120" height="64" fill="#FAF6EF" />
                    <path d="M0 0 H120 V24 L66 50 Q60 53 54 50 L0 24 Z" fill={s.flap} />
                    <path d="M8 23 L57 46 Q60 47.5 63 46 L112 23" fill="none" stroke={s.trim} strokeWidth="1.2" strokeDasharray="0.5 3" strokeLinecap="round" />
                    <circle cx="60" cy="50" r="7" fill="#DDBB7A" />
                  </svg>
                  <span className={`mt-2 block text-sm ${on ? 'font-bold' : ''}`}>{s.name}</span>
                  <span className="block text-xs text-muted">{DECOR_NAMES[s.decor]}</span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <article className="relative flex h-[794px] w-[560px] max-w-full flex-none flex-col items-center overflow-hidden bg-cream text-center shadow-[0_20px_50px_rgba(58,51,44,.18)] print:h-[210mm] print:w-[148mm] print:shadow-none">
          <div className="w-full">
            <FlapHeader theme={theme} height={250} sealSize={80} decor={<TopDecor kind={theme.decor} />}>
              <div className="pt-[50px] text-surface">
                <div className="text-[17px] tracking-wide opacity-90">{t.ribbon}</div>
                <div className="px-6 font-display text-[clamp(36px,10vw,58px)] leading-[1.2]">{event.hosts || event.title}</div>
                <div className="text-[17px] opacity-90">{thaiDate(event.date)}</div>
              </div>
            </FlapHeader>
          </div>

          <h2 className="mt-[50px] font-display text-[34px] font-normal leading-tight">{t.cta}</h2>
          <div className="mt-4 rounded-[22px] border-2 border-ink bg-white p-3.5 shadow-[0_12px_28px_rgba(58,51,44,.08)]">
            <QRCodeSVG value={guestUrl} size={220} level="M" fgColor="#3A332C" />
          </div>
          <ol className="mt-6 flex flex-wrap justify-center gap-3.5 px-4">
            {['ใส่ชื่อ', 'โอนพร้อมเพย์', 'แนบสลิป'].map((s, i) => (
              <li key={s} className="flex items-center gap-2 text-[17px] font-semibold">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sand text-[15px] font-bold text-clay-deep">{i + 1}</span>{s}
              </li>
            ))}
          </ol>
          <p className="mt-2.5 font-hand text-base text-clay-deep">ไม่ต้องลงแอป เงินเข้าบัญชีเจ้าภาพโดยตรง</p>
          <div className="mb-[26px] mt-auto"><Wordmark className="text-[17px]" /></div>
        </article>
      </div>
    </div>
  )
}
