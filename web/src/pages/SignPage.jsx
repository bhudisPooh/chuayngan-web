import { Link, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { Printer, ArrowLeft } from 'lucide-react'
import { getEvent } from '../lib/store.js'
import { EVENT_TYPES } from '../lib/eventTypes.js'
import { thaiDate } from '../lib/format.js'
import { EnvelopeMark } from '../components/Logo.jsx'
import NotFound from './NotFound.jsx'

// Printable table sign (A5-ish card). The QR opens the guest page, not a fixed PromptPay amount.
export default function SignPage() {
  const { slug } = useParams()
  const event = getEvent(slug)
  if (!event) return <NotFound />
  const t = EVENT_TYPES[event.type] || EVENT_TYPES.other
  const guestUrl = `${window.location.origin}/e/${event.slug}`

  return (
    <div className="min-h-screen bg-stone-100 py-8 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-6 flex max-w-md justify-between px-4">
        <Link to={`/host/events/${slug}`} className="btn-ghost"><ArrowLeft className="h-5 w-5" /> กลับ</Link>
        <button className="btn-primary" onClick={() => window.print()}><Printer className="h-5 w-5" /> พิมพ์</button>
      </div>

      <div className="mx-auto max-w-md overflow-hidden rounded-3xl bg-white shadow-lg print:shadow-none">
        <div className={`h-3 ${t.accent}`} />
        <div className="px-10 py-10 text-center">
          <p className="text-sm tracking-widest text-stone-400">{t.label}</p>
          <h1 className="mt-2 text-3xl font-bold">{event.title}</h1>
          <p className="mt-1 text-stone-500">{thaiDate(event.date)}</p>
          <div className="my-8 inline-block rounded-2xl border border-stone-200 p-4">
            <QRCodeSVG value={guestUrl} size={240} level="M" />
          </div>
          <p className="text-xl font-semibold">สแกนเพื่อร่วม{t.short === 'งานศพ' ? 'ทำบุญ' : 'ใส่ซอง'}</p>
          <p className="mt-1 text-stone-500">ใส่ชื่อ · โอนพร้อมเพย์ · แนบสลิป</p>
          <div className="mt-8 flex items-center justify-center gap-2 text-sm text-stone-400">
            <EnvelopeMark className="h-5 w-5" /> ช่วยงาน
          </div>
        </div>
      </div>
    </div>
  )
}
