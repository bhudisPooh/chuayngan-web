import { useId } from 'react'

// Prajam yam: the four-petal flower of Thai gold-leaf work, drawn in a 40x40 space.
function Prajamyam() {
  return (
    <g>
      {[0, 90, 180, 270].map((r) => (
        <g key={r} transform={`rotate(${r} 20 20)`}>
          <path d="M20 17.5 C 15.5 14, 15.5 8.5, 20 3 C 24.5 8.5, 24.5 14, 20 17.5 Z" />
          <path d="M23 17 C 23.5 13.5, 26.5 12, 29 11 C 28 13.5, 26.5 16.5, 23 17 Z" />
        </g>
      ))}
      <rect x="17.9" y="17.9" width="4.2" height="4.2" transform="rotate(45 20 20)" />
    </g>
  )
}

// All-over lattice for dark panels. Purely decorative.
export function GoldLattice({ className = '' }) {
  const id = useId()
  return (
    <svg aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}>
      <defs>
        <pattern id={id} width="72" height="72" patternUnits="userSpaceOnUse" patternTransform="rotate(0)">
          <g fill="#D8B66A">
            <g transform="translate(16 16)"><Prajamyam /></g>
            {[[0, 0], [72, 0], [0, 72], [72, 72]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.2" />)}
          </g>
          <path d="M36 0 L72 36 L36 72 L0 36 Z" fill="none" stroke="#D8B66A" strokeWidth=".8" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}

// Double gold frame with stepped-in corners, as on Thai doors, cabinets and invitations.
export function InviteFrame({ className = '' }) {
  const corner = (
    <svg viewBox="0 0 72 72" className="h-full w-full">
      <g fill="none" stroke="#D8B66A">
        <path d="M1 72 V37 H13 V25 H25 V13 H37 V1 H72" strokeWidth="1.6" />
        <path d="M8 72 V44 H20 V32 H32 V20 H44 V8 H72" strokeWidth=".9" />
      </g>
      <g fill="#D8B66A" transform="translate(2 2) scale(.5)"><Prajamyam /></g>
    </svg>
  )
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute ${className}`}>
      {['left-0 top-0', 'right-0 top-0 rotate-90', 'bottom-0 right-0 rotate-180', 'bottom-0 left-0 -rotate-90'].map((c) => (
        <div key={c} className={`absolute h-[48px] w-[48px] sm:h-[72px] sm:w-[72px] ${c}`}>{corner}</div>
      ))}
      {/* Straight runs between the corners: outer line 1px in, inner line 8px in (scaled on phones). */}
      {['top-0', 'bottom-0 rotate-180'].map((c) => (
        <div key={c} className={`absolute inset-x-[48px] h-2.5 sm:inset-x-[72px] ${c}`}>
          <i className="absolute inset-x-0 top-0 h-[1.5px] bg-gold" /><i className="absolute inset-x-0 top-[5px] h-px bg-gold/80 sm:top-[7.5px]" />
        </div>
      ))}
      {['left-0', 'right-0 rotate-180'].map((c) => (
        <div key={c} className={`absolute inset-y-[48px] w-2.5 sm:inset-y-[72px] ${c}`}>
          <i className="absolute inset-y-0 left-0 w-[1.5px] bg-gold" /><i className="absolute inset-y-0 left-[5px] w-px bg-gold/80 sm:left-[7.5px]" />
        </div>
      ))}
    </div>
  )
}

export function Flower({ className = 'h-6 w-6' }) {
  return <svg aria-hidden="true" viewBox="0 0 40 40" className={className} fill="currentColor"><Prajamyam /></svg>
}
