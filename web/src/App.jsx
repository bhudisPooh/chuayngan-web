import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Landing from './pages/Landing.jsx'
import GuestPage from './pages/GuestPage.jsx'
import HostNew from './pages/HostNew.jsx'
import HostDashboard from './pages/HostDashboard.jsx'
import HostEvents from './pages/HostEvents.jsx'
import SignPage from './pages/SignPage.jsx'
import Checkout from './pages/Checkout.jsx'
import Login from './pages/Login.jsx'
import { Privacy, Terms } from './pages/Legal.jsx'
import NotFound from './pages/NotFound.jsx'
import { Loading } from './components/PageState.jsx'
import { useSession } from './lib/session.jsx'

// Host pages need a signed-in host; guests never do. The API checks again on every call.
function Host({ children }) {
  const loc = useLocation()
  const { status } = useSession()
  if (status === 'loading') return <Loading />
  if (status === 'out') return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      {/* The signs pictured on the landing page and in the ads point here. */}
      <Route path="/e/demo" element={<GuestPage key="demo" demo />} />
      <Route path="/e/:slug" element={<GuestPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/host" element={<Host><HostEvents /></Host>} />
      <Route path="/host/new" element={<Host><HostNew /></Host>} />
      <Route path="/host/events/:slug" element={<Host><HostDashboard /></Host>} />
      <Route path="/host/events/:slug/checkout" element={<Host><Checkout /></Host>} />
      <Route path="/host/events/:slug/sign" element={<Host><SignPage /></Host>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
