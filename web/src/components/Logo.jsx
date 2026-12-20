import { Link } from 'react-router-dom'

export function EnvelopeMark({ className = 'h-8 w-8' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="6" y="14" width="52" height="36" rx="6" fill="#B08A35" />
      <path d="M6 20l26 16 26-16" fill="none" stroke="#FBF8F3" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  )
}

export default function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <EnvelopeMark />
      <span className="text-xl font-bold tracking-tight">ช่วยงาน</span>
    </Link>
  )
}
