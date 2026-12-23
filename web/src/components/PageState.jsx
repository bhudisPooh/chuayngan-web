import { Navigate, useLocation } from 'react-router-dom'
import Layout from './Layout.jsx'
import { Seal } from './Logo.jsx'
import NotFound from '../pages/NotFound.jsx'
import { errorText } from '../lib/api.js'

export function Loading({ bare = false }) {
  const body = (
    <div role="status" aria-live="polite" className="flex flex-col items-center justify-center gap-3 py-28 text-muted">
      <span className="cn-spin"><Seal size={44} /></span>
      <span className="text-[15px]">กำลังโหลด…</span>
    </div>
  )
  return bare ? <div className="min-h-screen bg-cream">{body}</div> : <Layout>{body}</Layout>
}

// What to show instead of a page while its data loads or after it failed.
// Returns null when the data is ready.
export function pageState({ loading, error, reload }, { bare = false } = {}) {
  if (loading) return <Loading bare={bare} />
  if (!error) return null
  if (error.status === 404) return <NotFound />
  if (error.status === 401) return <ToLogin />
  const body = (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="font-display text-3xl font-semibold">โหลดไม่สำเร็จ</h1>
      <p className="mt-2 text-muted">{errorText(error)}</p>
      <button type="button" className="btn-primary mt-6" onClick={reload}>ลองใหม่</button>
    </div>
  )
  return bare ? <div className="min-h-screen bg-cream">{body}</div> : <Layout>{body}</Layout>
}

function ToLogin() {
  const loc = useLocation()
  return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />
}
