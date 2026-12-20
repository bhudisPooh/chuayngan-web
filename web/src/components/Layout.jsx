import { NavLink } from 'react-router-dom'
import Logo from './Logo.jsx'

const navCls = ({ isActive }) =>
  `rounded-[10px] px-3.5 py-2 font-semibold ${isActive ? 'bg-sand text-ink' : 'text-muted hover:bg-sand'}`

export default function Layout({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print border-b-[1.5px] border-line bg-cream">
        <div className="mx-auto flex min-h-[76px] max-w-[1280px] flex-wrap items-center justify-between gap-3 px-[max(5vw,16px)] py-3">
          <Logo />
          <nav className="flex items-center gap-1.5">
            <NavLink to="/host" end className={navCls}>งานของฉัน</NavLink>
            <NavLink to="/host/new" className="btn-dark min-h-[42px] rounded-xl px-4">สร้างงาน</NavLink>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="no-print border-t-[1.5px] border-line py-6 text-center text-sm text-muted">
        © {new Date().getFullYear()} ช่วยงาน · เงินทุกบาทโอนตรงเข้าบัญชีเจ้าภาพ ไม่หักจากยอดซอง
      </footer>
    </div>
  )
}
