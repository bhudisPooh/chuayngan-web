import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Printer, Download, Copy, Plus, Trash2, ExternalLink, Banknote, Smartphone } from 'lucide-react'
import toast from 'react-hot-toast'
import Layout from '../components/Layout.jsx'
import { getEvent, listGifts, addGift, removeGift } from '../lib/store.js'
import { EVENT_TYPES } from '../lib/eventTypes.js'
import { baht, thaiDate, thaiTime, downloadCsv } from '../lib/format.js'
import NotFound from './NotFound.jsx'

export default function HostDashboard() {
  const { slug } = useParams()
  const event = getEvent(slug)
  const [gifts, setGifts] = useState(() => listGifts(slug))
  const [q, setQ] = useState('')
  const [cash, setCash] = useState({ name: '', amount: '' })

  if (!event) return <NotFound />
  const t = EVENT_TYPES[event.type] || EVENT_TYPES.other
  const guestUrl = `${window.location.origin}/e/${event.slug}`
  const total = gifts.reduce((s, g) => s + g.amount, 0)
  const transfer = gifts.filter((g) => g.method === 'transfer').reduce((s, g) => s + g.amount, 0)
  const shown = gifts.filter((g) => g.name.toLowerCase().includes(q.toLowerCase()))

  function addCash(e) {
    e.preventDefault()
    const amount = Number(cash.amount)
    if (!cash.name.trim() || !(amount > 0)) return toast.error('ใส่ชื่อและจำนวนเงิน')
    addGift(slug, { name: cash.name.trim(), amount, message: '', method: 'cash' })
    setGifts(listGifts(slug))
    setCash({ name: '', amount: '' })
    toast.success('บันทึกซองกระดาษแล้ว')
  }

  function del(id) {
    if (!confirm('ลบรายการนี้?')) return
    removeGift(id)
    setGifts(listGifts(slug))
  }

  function exportCsv() {
    downloadCsv(`${event.title}.csv`, [
      ['ชื่อ', 'จำนวนเงิน', 'ช่องทาง', 'คำอวยพร', 'เวลา'],
      ...gifts.map((g) => [g.name, g.amount, g.method === 'cash' ? 'ซองกระดาษ' : 'โอน', g.message, thaiTime(g.createdAt)]),
    ])
  }

  return (
    <Layout wide>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className={`rounded-full border px-2 py-0.5 text-xs ${t.soft}`}>{t.short}</span>
            <h1 className="mt-1 text-2xl font-bold">{event.title}</h1>
            <p className="text-stone-500">{thaiDate(event.date)}{event.venue ? ` · ${event.venue}` : ''}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={`/host/events/${slug}/sign`} className="btn-primary"><Printer className="h-5 w-5" /> ป้าย QR</Link>
            <button className="btn-ghost" onClick={exportCsv}><Download className="h-5 w-5" /> Excel</button>
          </div>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <Stat label="ยอดรวม" value={baht(total)} big />
          <Stat label="จำนวนซอง" value={`${gifts.length} ซอง`} />
          <Stat label="โอน / ซองกระดาษ" value={`${baht(transfer)} / ${baht(total - transfer)}`} />
        </div>

        <div className="card mb-6 flex flex-wrap items-center gap-3 p-4">
          <span className="text-sm text-stone-500">ลิงก์สำหรับแขก</span>
          <code className="flex-1 truncate rounded-lg bg-stone-100 px-3 py-2 text-sm">{guestUrl}</code>
          <button className="btn-ghost py-2" onClick={() => { navigator.clipboard.writeText(guestUrl); toast.success('คัดลอกแล้ว') }}>
            <Copy className="h-4 w-4" /> คัดลอก
          </button>
          <a className="btn-ghost py-2" href={`/e/${slug}`} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /> เปิด</a>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="card p-0 lg:col-span-2">
            <div className="flex items-center justify-between border-b border-stone-200 p-4">
              <h2 className="font-semibold">รายชื่อ</h2>
              <input className="input max-w-xs py-2 text-base" placeholder="ค้นหาชื่อ" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            {shown.length === 0 ? (
              <p className="p-6 text-center text-stone-400">ยังไม่มีรายการ</p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {shown.map((g) => (
                  <li key={g.id} className="flex items-start gap-3 p-4">
                    <span className="mt-1 text-stone-400" title={g.method === 'cash' ? 'ซองกระดาษ' : 'โอน'}>
                      {g.method === 'cash' ? <Banknote className="h-5 w-5" /> : <Smartphone className="h-5 w-5" />}
                    </span>
                    <div className="flex-1">
                      <div className="font-medium">{g.name}</div>
                      {g.message && <div className="text-sm text-stone-600">“{g.message}”</div>}
                      <div className="text-xs text-stone-400">{thaiTime(g.createdAt)}</div>
                    </div>
                    <div className="font-semibold">{baht(g.amount)}</div>
                    <button className="text-stone-300 hover:text-rose-500" onClick={() => del(g.id)} aria-label="ลบ"><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <form onSubmit={addCash} className="card h-fit space-y-3 p-4">
            <h2 className="font-semibold">บันทึกซองกระดาษ</h2>
            <input className="input" placeholder="ชื่อ" value={cash.name} onChange={(e) => setCash({ ...cash, name: e.target.value })} />
            <input className="input" inputMode="numeric" placeholder="จำนวนเงิน" value={cash.amount}
              onChange={(e) => setCash({ ...cash, amount: e.target.value.replace(/[^0-9]/g, '') })} />
            <button className="btn-primary w-full"><Plus className="h-5 w-5" /> เพิ่ม</button>
          </form>
        </div>
      </div>
    </Layout>
  )
}

function Stat({ label, value, big }) {
  return (
    <div className="card p-5">
      <div className="text-sm text-stone-500">{label}</div>
      <div className={`mt-1 font-bold ${big ? 'text-3xl text-gold-600' : 'text-xl'}`}>{value}</div>
    </div>
  )
}
