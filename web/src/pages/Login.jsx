import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import Logo from '../components/Logo.jsx'
import { GoldLattice, InviteFrame } from '../components/ThaiOrnament.jsx'
import { LegalLinks } from '../components/Layout.jsx'
import { Loading } from '../components/PageState.jsx'
import { useSession } from '../lib/session.jsx'
import { api, errorText } from '../lib/api.js'

// Only allow redirects inside the host area, never to another site.
const safeNext = (n) => (n && n.startsWith('/host') ? n : '/host')

function LineIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#fff" d="M12 3C6.5 3 2 6.6 2 11.1c0 4 3.6 7.4 8.4 8 .3.1.8.2.9.5.1.3.1.7 0 1l-.1.9c0 .3-.2 1 .9.6 1.1-.5 5.9-3.5 8.1-6 1.5-1.6 2.2-3.3 2.2-5C22 6.6 17.5 3 12 3Z" />
      <path fill="#06C755" d="M8.6 13.4H6.6V9.1h.8v3.6h1.2v.7Zm1.4 0h-.8V9.1h.8v4.3Zm4.1 0h-.7l-1.9-2.6v2.6h-.8V9.1h.7l1.9 2.6V9.1h.8v4.3Zm3.3-3.6h-1.2v.8h1.2v.7h-1.2v.8h1.2v.7h-2V9.1h2v.7Z" />
    </svg>
  )
}

export default function Login() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const { status, refresh } = useSession()
  const [opts, setOpts] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.options().then(setOpts, () => setOpts({ login: { line: false, dev: false } }))
  }, [])
  useEffect(() => {
    if (params.get('error') === 'line') toast.error('เข้าสู่ระบบด้วย LINE ไม่สำเร็จ ลองใหม่อีกครั้ง')
  }, [params])

  if (status === 'loading' || !opts) return <Loading bare />
  if (status === 'in') return <Navigate to={next} replace />
  const demo = !opts.login.line && opts.login.dev

  async function line() {
    // Real LINE Login: the API runs the OAuth round trip and sets an httpOnly cookie.
    if (opts.login.line) {
      window.location.assign(`/auth/line?next=${encodeURIComponent(next)}`)
      return
    }
    setBusy(true)
    try {
      await api.devLogin()
      await refresh()
      nav(next, { replace: true })
    } catch (e) {
      toast.error(errorText(e))
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-surface px-[max(5vw,16px)] py-4"><Logo /></header>
      <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-maroon px-7 py-16 sm:px-4">
        <GoldLattice className="opacity-[.13]" />
        <InviteFrame className="inset-3 sm:inset-5" />
        <div className="relative w-full max-w-[420px] rounded-xl bg-surface p-7 text-center shadow-[0_24px_60px_rgba(58,10,19,.35)] sm:p-8">
          <h1 className="font-display text-[34px] font-semibold leading-tight">เข้าสู่ระบบเจ้าภาพ</h1>
          <p className="mt-2 text-muted">ใช้บัญชี LINE ที่มีอยู่แล้ว ไม่ต้องสมัครหรือจำรหัสผ่าน</p>
          <button type="button" onClick={line} disabled={busy || !(opts.login.line || opts.login.dev)}
            className="mt-7 flex min-h-[56px] w-full items-center justify-center gap-3 rounded-[10px] bg-[#06C755] text-lg font-bold text-white hover:bg-[#05B34C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-60">
            <LineIcon /> เข้าสู่ระบบด้วย LINE
          </button>
          {demo && <p className="mt-2 text-xs text-muted">โหมดทดลอง: ยังไม่เชื่อม LINE จริง กดแล้วเข้าเป็นเจ้าภาพทดลอง</p>}
          {!opts.login.line && !opts.login.dev && <p className="mt-2 text-xs text-maroon-dark">ระบบเข้าสู่ระบบยังไม่พร้อม ลองใหม่ภายหลัง</p>}
          <ul className="mt-7 space-y-2 text-left text-[15px]">
            <li className="flex gap-2.5"><span aria-hidden="true" className="text-sage-dark">✓</span>เราเห็นแค่ชื่อและรูปโปรไฟล์ LINE ไม่เห็นแชตหรือเพื่อน</li>
            <li className="flex gap-2.5"><span aria-hidden="true" className="text-sage-dark">✓</span>แจ้งเตือนซองเข้าทาง LINE ได้ในอนาคต</li>
          </ul>
          <p className="mt-7 text-sm text-muted">แขกไม่ต้องเข้าสู่ระบบ สแกน QR แล้วใส่ซองได้เลย</p>
          <p className="mt-1 text-sm"><Link to="/" className="text-muted underline underline-offset-2">กลับหน้าแรก</Link></p>
        </div>
      </main>
      <footer className="bg-surface py-6 text-sm"><LegalLinks /></footer>
    </div>
  )
}
