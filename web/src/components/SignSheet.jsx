import { QRCodeSVG } from 'qrcode.react'
import FlapHeader, { TopDecor } from './FlapHeader.jsx'
import { SignPhotos } from './SignPhotos.jsx'
import { Wordmark } from './Logo.jsx'
import { thaiDate } from '../lib/format.js'

const STEPS = ['ใส่ชื่อ', 'โอนพร้อมเพย์', 'แนบสลิป']

function Steps({ className = '' }) {
  return (
    <ol className={`flex flex-wrap justify-center gap-3.5 ${className}`}>
      {STEPS.map((s, i) => (
        <li key={s} className="flex items-center gap-2 text-[17px] font-semibold">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sand text-[15px] font-bold text-maroon">{i + 1}</span>{s}
        </li>
      ))}
    </ol>
  )
}

// Portrait sign drawn at A5 (560 × 794 px = 148 × 210 mm). A6, A4 and A3 share the
// paper ratio, so print scales this same layout with CSS zoom.
export function SignSheet({ event, t, theme, guestUrl, photos, className = '', style }) {
  const hasPhotos = photos.length > 0
  return (
    <article style={style}
      className={`relative flex h-[794px] w-[560px] flex-none flex-col items-center overflow-hidden bg-cream text-center print:h-[210mm] print:w-[148mm] ${className}`}>
      <div className="w-full">
        <FlapHeader theme={theme} height={hasPhotos ? 214 : 250} sealSize={hasPhotos ? 70 : 80} decor={<TopDecor kind={theme.decor} />}>
          <div className={`${hasPhotos ? 'pt-[40px]' : 'pt-[50px]'} text-surface`}>
            <div className="text-[17px] tracking-wide opacity-90">{t.ribbon}</div>
            <div className="px-6 font-display font-semibold text-[58px] leading-[1.2]">{event.hosts || event.title}</div>
            <div className="text-[17px] opacity-90">{thaiDate(event.date)}</div>
          </div>
        </FlapHeader>
      </div>

      {hasPhotos && <div className="mt-8"><SignPhotos photos={photos} frame={t.frame} /></div>}
      <h2 className={`${hasPhotos ? 'mt-4 text-[28px]' : 'mt-[50px] text-[34px]'} font-display font-semibold leading-tight`}>{t.cta}</h2>
      <div className={`${hasPhotos ? 'mt-2.5 p-3' : 'mt-4 p-3.5'} rounded-[22px] border-2 border-ink bg-white shadow-[0_12px_28px_rgba(42,32,36,.08)]`}>
        <QRCodeSVG value={guestUrl} size={hasPhotos ? 176 : 220} level="M" fgColor="#2A2024" />
      </div>
      <Steps className={`${hasPhotos ? 'mt-4' : 'mt-6'} px-4`} />
      <p className="mt-2.5 font-display font-semibold text-base text-maroon">ไม่ต้องลงแอป เงินเข้าบัญชีเจ้าภาพโดยตรง</p>
      <div className="mb-[26px] mt-auto"><Wordmark className="text-[17px]" /></div>
    </article>
  )
}

// One face of the fold-in-half tent card: landscape, 794 × 561 px = 210 × 148.5 mm.
export function TentFace({ event, t, theme, guestUrl, photos, className = '', style }) {
  const hasPhotos = photos.length > 0
  return (
    <article style={style}
      className={`relative flex h-[561px] w-[794px] flex-none flex-col overflow-hidden bg-cream text-center print:h-[148.5mm] print:w-[210mm] ${className}`}>
      <FlapHeader theme={theme} height={172} sealSize={58} decor={<TopDecor kind={theme.decor} count={21} />}>
        <div className="pt-[34px] text-surface">
          <div className="text-[15px] tracking-wide opacity-90">{t.ribbon} · {thaiDate(event.date)}</div>
          <div className="px-10 font-display font-semibold text-[44px] leading-[1.2]">{event.hosts || event.title}</div>
        </div>
      </FlapHeader>

      <div className="flex flex-1 items-center justify-center gap-12 px-12 pb-10 pt-4">
        {hasPhotos ? (
          <div className="flex-none"><SignPhotos photos={photos} frame={t.frame} /></div>
        ) : (
          <div className="flex flex-col items-center">
            <h2 className="font-display text-[34px] font-semibold leading-tight">{t.cta}</h2>
            <Steps className="mt-4 flex-col items-start" />
            <p className="mt-3 font-display font-semibold text-base text-maroon">ไม่ต้องลงแอป<br />เงินเข้าบัญชีเจ้าภาพโดยตรง</p>
          </div>
        )}
        <div className="flex flex-none flex-col items-center">
          {hasPhotos && <h2 className="mb-2 font-display text-[24px] font-semibold leading-tight">{t.cta}</h2>}
          <div className="rounded-[20px] border-2 border-ink bg-white p-3 shadow-[0_12px_28px_rgba(42,32,36,.08)]">
            <QRCodeSVG value={guestUrl} size={hasPhotos ? 170 : 196} level="M" fgColor="#2A2024" />
          </div>
          {hasPhotos && <p className="mt-2 text-[15px] font-semibold">ใส่ชื่อ · โอน · แนบสลิป</p>}
        </div>
      </div>
      <div className="absolute bottom-3.5 left-0 right-0 flex justify-center"><Wordmark className="text-[15px]" /></div>
    </article>
  )
}
