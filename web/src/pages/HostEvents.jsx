import { Link } from 'react-router-dom'
import Layout from '../components/Layout.jsx'
import { pageState } from '../components/PageState.jsx'
import { EVENT_TYPES, themeFor } from '../lib/eventTypes.js'
import { baht, thaiDate } from '../lib/format.js'
import { api } from '../lib/api.js'
import { useLoad } from '../lib/useLoad.js'

export default function HostEvents() {
  const load = useLoad(() => api.events(), [])
  const wait = pageState(load)
  if (wait) return wait
  const events = load.data
  return (
    <Layout>
      <div className="mx-auto max-w-3xl px-[max(5vw,16px)] py-10">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl font-normal">งานของฉัน</h1>
          <Link to="/host/new" className="btn-primary no-underline">สร้างงานใหม่</Link>
        </div>
        {events.length === 0 && (
          <div className="card p-10 text-center text-muted">ยังไม่มีงาน สร้างงานแรกแล้วรับป้าย QR ได้ทันที</div>
        )}
        <ul className="space-y-3">
          {events.map((e) => {
            const t = EVENT_TYPES[e.type] || EVENT_TYPES.other
            const theme = themeFor(e)
            return (
              <li key={e.slug}>
                <Link to={`/host/events/${e.slug}`} className="card flex items-center gap-4 p-5 no-underline transition hover:border-ink">
                  <span className="h-12 w-1.5 flex-none rounded-full" style={{ background: theme.flap }} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm text-muted">{t.short} · {thaiDate(e.date)}</div>
                    <h2 className="truncate text-lg font-bold">{e.title}</h2>
                    {e.paid === false && <span className="mt-1 inline-block rounded-full bg-[#F6E1DA] px-2.5 py-0.5 text-xs font-bold text-clay-deep">รอชำระค่าบริการ</span>}
                  </div>
                  <div className="text-right">
                    <div className="font-display text-2xl">{baht(e.total)}</div>
                    <div className="text-sm text-muted">{e.giftCount} ซอง</div>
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
