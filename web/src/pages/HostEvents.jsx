import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import Layout from '../components/Layout.jsx'
import { listEvents, listGifts } from '../lib/store.js'
import { EVENT_TYPES } from '../lib/eventTypes.js'
import { baht, thaiDate } from '../lib/format.js'

export default function HostEvents() {
  const events = listEvents()
  return (
    <Layout>
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold">งานของฉัน</h1>
          <Link to="/host/new" className="btn-primary"><Plus className="h-5 w-5" /> สร้างงาน</Link>
        </div>
        {events.length === 0 && <p className="text-stone-500">ยังไม่มีงาน</p>}
        <ul className="space-y-3">
          {events.map((e) => {
            const gifts = listGifts(e.slug)
            const total = gifts.reduce((s, g) => s + g.amount, 0)
            const t = EVENT_TYPES[e.type] || EVENT_TYPES.other
            return (
              <li key={e.slug}>
                <Link to={`/host/events/${e.slug}`} className="card flex items-center justify-between p-5 hover:border-gold-400">
                  <div>
                    <span className={`rounded-full border px-2 py-0.5 text-xs ${t.soft}`}>{t.short}</span>
                    <h2 className="mt-1 text-lg font-semibold">{e.title}</h2>
                    <p className="text-sm text-stone-500">{thaiDate(e.date)}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-bold">{baht(total)}</div>
                    <div className="text-sm text-stone-500">{gifts.length} ซอง</div>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </Layout>
  )
}
