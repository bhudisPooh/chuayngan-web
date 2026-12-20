import { Link, NavLink, useNavigate } from 'react-router-dom'
import Logo from './Logo.jsx'
import { getSession, signOut } from '../lib/session.js'

export function LegalLinks({ className = '' }) {
  return (
    <nav aria-label="นโยบาย" className={`flex justify-center gap-4 ${className}`}>
      <Link to="/privacy" className="text-muted underline-offset-2 hover:text-ink">นโยบายความเป็นส่วนตัว</Link>
      <Link to="/terms" className="text-muted underline-offset-2 hover:text-ink">เงื่อนไขการใช้บริการ</Link>
    </nav>
  )
}

const navCls = ({ isActive }) =>
  `whitespace-nowrap rounded-[10px] px-2 py-2 text-[15px] font-semibold sm:px-3.5 sm:text-base ${isActive ? 'bg-sand text-ink' : 'text-muted hover:bg-sand'}`

export default function Layout({ children }) {
  const session = getSession()
  const nav = useNavigate()
  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print border-b-[1.5px] border-line bg-cream">
        <div className="mx-auto flex min-h-[64px] max-w-[1280px] items-center justify-between gap-3 px-[max(5vw,16px)] py-3 sm:min-h-[76px]">
          <Logo />
          <nav className="flex items-center gap-1">
            <NavLink to="/host" end className={navCls}>งานของฉัน</NavLink>
            <NavLink to="/host/new" className="btn-dark min-h-[42px] whitespace-nowrap rounded-xl px-3 text-[15px] sm:px-4 sm:text-base">สร้างงาน</NavLink>
            {session && (
              <button type="button" onClick={() => { signOut(); nav('/') }}
                className="hidden whitespace-nowrap rounded-[10px] px-3 py-2 text-[15px] font-semibold text-muted hover:bg-sand sm:block">
                ออกจากระบบ
              </button>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="no-print border-t-[1.5px] border-line py-6 text-center text-sm text-muted">
        © {new Date().getFullYear()} ช่วยงาน · เงินทุกบาทโอนตรงเข้าบัญชีเจ้าภาพ ไม่หักจากยอดซอง
        <LegalLinks className="mt-2" />
      </footer>
    </div>
  )
}
