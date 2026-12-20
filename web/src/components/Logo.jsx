import { Link } from 'react-router-dom'

// Eight-petal Thai flower pressed into the seal, drawn in the seal's 64x64 space.
// Neutral enough for weddings, ordinations and funerals alike.
export function SealFlower() {
  return (
    <g>
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d="M32 32 C 28.5 27, 28.5 19.5, 32 15.5 C 35.5 19.5, 35.5 27, 32 32 Z"
          fill="#8E4A3A" transform={`rotate(${i * 45} 32 32)`} opacity={i % 2 ? 0.72 : 1} />
      ))}
      <circle cx="32" cy="32" r="4.2" fill="#DDBB7A" stroke="#8E4A3A" strokeWidth="1.4" />
      <circle cx="32" cy="32" r="1.4" fill="#8E4A3A" />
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
    <Link to="/" aria-label="ช่วยงาน หน้าแรก" className="flex-none no-underline">
      <Wordmark className="text-[22px] sm:text-[28px]" />
    </Link>
  )
}
