import { Link } from 'react-router-dom'

// Gold scalloped seal with "ช", used on envelopes and signs.
export function Seal({ size = 64, className = '' }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="27" fill="#DDBB7A" stroke="#DDBB7A" strokeWidth="8" strokeDasharray="6 4" strokeLinecap="round" />
      <circle cx="32" cy="32" r="21" fill="none" stroke="#B08A4A" strokeWidth="1.5" />
      <text x="32" y="41" textAnchor="middle" fontFamily="Chonburi, serif" fontSize="24" fill="#8E4A3A">ช</text>
    </svg>
  )
}

export function Wordmark({ className = 'text-[28px]' }) {
  return (
    <span className={`flex items-center gap-2.5 font-display leading-none ${className}`}>
      <span className="h-3.5 w-3.5 rounded-full bg-clay" aria-hidden="true" />
      ช่วยงาน
    </span>
  )
}

export default function Logo() {
  return (
    <Link to="/" aria-label="ช่วยงาน หน้าแรก" className="no-underline">
      <Wordmark />
    </Link>
  )
}
