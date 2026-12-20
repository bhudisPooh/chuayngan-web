import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { EVENT_TYPES, SIGN_THEMES, SIGN_SIZES, themeFor, sizeFor, photoLimit, planFor } from '../lib/eventTypes.js'
import { PhotoPanel } from '../components/SignPhotos.jsx'
import { SignSheet, TentFace } from '../components/SignSheet.jsx'
import { pageState } from '../components/PageState.jsx'
import { api, errorText } from '../lib/api.js'
import { useLoad } from '../lib/useLoad.js'

const DECOR_NAMES = { jasmine: 'พวงมะลิ', lotus: 'ดอกบัว', dots: 'จุดเรียบ' }
const PX_PER_CM = 560 / 14.8

// Shrinks a fixed-size sign to fit the screen. Print ignores it.
function FitPreview({ width, height, children }) {
  const box = useRef(null)
  const [scale, setScale] = useState(1)
  useEffect(() => {
    const el = box.current
    const ro = new ResizeObserver(([e]) => setScale(Math.min(1, e.contentRect.width / width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [width])
  return (
    <div ref={box} className="w-full" style={{ maxWidth: width }}>
      <div className="origin-top-left shadow-[0_20px_50px_rgba(58,51,44,.18)]" style={{ width, height, zoom: scale }}>{children}</div>
    </div>
  )
}

// Size picker card: what each size is good for, in plain words.
function SizePicker({ size, onPick }) {
  return (
    <fieldset className="card w-full p-6">
      <legend className="sr-only">ขนาดป้าย</legend>
      <h2 className="font-display text-2xl font-normal">ขนาดป้าย</h2>
      <p className="hint mt-1">ทุกขนาดใช้ธีมและรูปเดียวกัน เราจัดวางให้พอดีกับกระดาษ</p>
      <div className="mt-4 space-y-2.5">
        {SIGN_SIZES.map((s) => {
          const on = s.id === size.id
          return (
            <label key={s.id} className={`block cursor-pointer rounded-[14px] border-2 p-3.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-clay ${on ? 'border-ink bg-surface' : 'border-line hover:border-muted'}`}>
              <input type="radio" name="size" value={s.id} checked={on} onChange={() => onPick(s)} className="sr-only" />
              <span className="flex items-baseline justify-between gap-3">
                <span className={on ? 'font-bold' : 'font-semibold'}>{s.name}</span>
                <span className="flex-none rounded-full bg-sand px-2.5 py-0.5 text-xs font-bold text-clay-deep">{s.paper}</span>
              </span>
              <span className="mt-0.5 block text-xs text-muted">{s.dims}</span>
              <span className="mt-1.5 block text-sm leading-snug">{s.fit}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

// Printable sign. The QR opens the guest page, not a fixed PromptPay amount.
export default function SignPage() {
  const { slug } = useParams()
  const load = useLoad(() => api.event(slug), [slug])
  const [draft, setDraft] = useState(null) // live preview while dragging a photo
  const wait = pageState(load)
  if (wait) return wait
  const event = load.data
  const t = EVENT_TYPES[event.type] || EVENT_TYPES.other
  const theme = themeFor(event)
  const size = sizeFor(event)
  const guestUrl = `${window.location.origin}/e/${event.slug}`
  const limit = photoLimit(event)
  const shown = draft || (event.photos || []).slice(0, limit)
  const props = { event, t, theme, guestUrl, photos: shown }

  // Printed QR width, so the host knows how far away people can scan it.
  const qrPx = size.tent ? (shown.length ? 170 : 196) : (shown.length ? 176 : 220) * size.zoom
  const qrCm = (qrPx / PX_PER_CM).toFixed(1)

  // Show the change at once, save in the background, and roll back if the save fails.
  async function save(patch) {
    const before = load.data
    load.setData({ ...before, ...patch })
    try {
      load.setData(await api.updateEvent(slug, patch))
    } catch (e) {
      load.setData(before)
      toast.error(errorText(e))
    }
  }
  const pick = (id) => save({ signTheme: id })
  const pickSize = (s) => save({ signSize: s.id })
  async function savePhotos(list) {
    await save({ photos: list })
    setDraft(null)
  }

  return (
    <div className="min-h-screen bg-sand print:bg-white">
      <style>{`@media print { @page { size: ${size.page}; margin: 0; } }`}</style>
      <div className="no-print border-b-[1.5px] border-line bg-cream">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-3 px-[max(5vw,16px)] py-3">
          <Link to={`/host/events/${slug}`} className="btn-ghost min-h-[44px] no-underline">‹ กลับไปสมุดซอง</Link>
          <button type="button" className="btn-primary min-h-[44px]" onClick={() => window.print()}>พิมพ์ป้าย ({size.short})</button>
        </div>
      </div>

      <div className="no-print mx-auto flex max-w-[1180px] flex-wrap items-start justify-center gap-10 px-[max(5vw,16px)] py-10">
        <div className="flex w-full max-w-[340px] flex-col gap-6">
          <SizePicker size={size} onPick={pickSize} />
          <PhotoPanel photos={shown} limit={limit} maxForType={t.maxPhotos} planName={planFor(event).name}
            isFuneral={t.frame === 'memorial'} slug={slug} onChange={savePhotos} onPreview={setDraft} />
          <fieldset className="card w-full p-6">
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
        </div>

        <figure className="flex w-full min-w-0 max-w-[794px] flex-1 flex-col items-center" data-size={size.id}>
          {size.tent ? (
            <>
              <FitPreview width={794} height={561}><TentFace {...props} /></FitPreview>
              <figcaption className="hint mt-4 max-w-[560px] text-center">
                พิมพ์ A4 แผ่นเดียวได้ 2 หน้าแบบนี้ หน้าบนกลับหัวไว้ พับครึ่งตามเส้นแล้วตั้งได้เลย · QR กว้างราว {qrCm} ซม.
              </figcaption>
            </>
          ) : (
            <>
              <FitPreview width={560} height={794}><SignSheet {...props} /></FitPreview>
              <figcaption className="hint mt-4 max-w-[560px] text-center">
                {size.name} ขนาดจริง {size.dims} · QR กว้างราว {qrCm} ซม.
              </figcaption>
            </>
          )}
        </figure>
      </div>

      {/* What actually goes to the printer. */}
      <div className="hidden print:block" data-print={size.id}>
        {size.tent ? (
          <div className="relative flex h-[297mm] w-[210mm] flex-col overflow-hidden">
            <TentFace {...props} className="rotate-180" />
            <TentFace {...props} />
            {/* fold line, drawn on top so it adds no height */}
            <div className="absolute inset-x-0 top-[148.5mm] border-t border-dashed border-[#B9AFA4]" />
          </div>
        ) : size.perSheet ? (
          <div className="grid h-[297mm] w-[210mm] grid-cols-2 grid-rows-2">
            {Array.from({ length: size.perSheet }, (_, i) => (
              <div key={i} className="flex items-center justify-center outline outline-[0.3mm] outline-dashed outline-[#D6CCC0]">
                <SignSheet {...props} style={{ zoom: size.zoom }} />
              </div>
            ))}
          </div>
        ) : (
          <SignSheet {...props} style={{ zoom: size.zoom }} />
        )}
      </div>
    </div>
  )
}
