import { Link } from 'react-router-dom'
import Logo from './Logo.jsx'

export default function Layout({ children, wide = false }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print border-b border-stone-200 bg-paper/90 backdrop-blur">
        <div className={`mx-auto flex items-center justify-between px-4 py-3 ${wide ? 'max-w-6xl' : 'max-w-5xl'}`}>
          <Logo />
          <nav className="flex items-center gap-2 text-sm">
            <Link to="/host" className="rounded-lg px-3 py-2 hover:bg-stone-100">งานของฉัน</Link>
            <Link to="/host/new" className="rounded-lg bg-ink px-3 py-2 font-medium text-white hover:bg-black">สร้างงาน</Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="no-print border-t border-stone-200 py-6 text-center text-sm text-stone-500">
        © {new Date().getFullYear()} ช่วยงาน · เงินทุกบาทโอนตรงเข้าบัญชีเจ้าภาพ
      </footer>
    </div>
  )
}
