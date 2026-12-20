import { Routes, Route } from 'react-router-dom'
import Landing from './pages/Landing.jsx'
import GuestPage from './pages/GuestPage.jsx'
import HostNew from './pages/HostNew.jsx'
import HostDashboard from './pages/HostDashboard.jsx'
import HostEvents from './pages/HostEvents.jsx'
import SignPage from './pages/SignPage.jsx'
import NotFound from './pages/NotFound.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/e/:slug" element={<GuestPage />} />
      <Route path="/host" element={<HostEvents />} />
      <Route path="/host/new" element={<HostNew />} />
      <Route path="/host/events/:slug" element={<HostDashboard />} />
      <Route path="/host/events/:slug/sign" element={<SignPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
