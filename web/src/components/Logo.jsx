import { Link } from 'react-router-dom'

// Eight-petal Thai flower pressed into the seal, drawn in the seal's 64x64 space.
// Neutral enough for weddings, ordinations and funerals alike.
export function SealFlower() {
  return (
    <g>
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d="M32 32 C 28.5 27, 28.5 19.5, 32 15.5 C 35.5 19.5, 35.5 27, 32 32 Z"
          fill="#6A1423" transform={`rotate(${i * 45} 32 32)`} opacity={i % 2 ? 0.72 : 1} />
      ))}
      <circle cx="32" cy="32" r="4.2" fill="#DDBB7A" stroke="#6A1423" strokeWidth="1.4" />
      <circle cx="32" cy="32" r="1.4" fill="#6A1423" />
    </g>
  )
}

// Gold scalloped seal with the flower, used on envelopes and signs.
export function Seal({ size = 64, className = '' }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="27" fill="#DDBB7A" stroke="#DDBB7A" strokeWidth="8" strokeDasharray="6 4" strokeLinecap="round" />
      <circle cx="32" cy="32" r="21" fill="none" stroke="#B08A4A" strokeWidth="1.5" />
      <SealFlower />
    </svg>
  )
}

export function Wordmark({ className = 'text-[24px]' }) {
  return (
    <span className={`flex items-center gap-[.4em] font-display font-semibold leading-none ${className}`}>
      <Seal size="1.4em" className="flex-none" />
      ช่วยงาน
    </span>
  )
}

export default function Logo() {
  return (
    <Link to="/" aria-label="ช่วยงาน หน้าแรก" className="flex-none no-underline">
      <Wordmark className="text-[22px] text-maroon sm:text-[24px]" />
    </Link>
  )
}
