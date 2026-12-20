import { Seal } from './Logo.jsx'

// Envelope-flap header: a coloured V with a dotted trim and the gold seal at its tip.
// Drawn at a fixed design width and stretched to fill; the seal stays round.
export default function FlapHeader({ theme, height = 200, sealSize = 64, decor = null, children }) {
  const tip = height - 8
  return (
    <header className="relative" style={{ height }}>
      <svg aria-hidden="true" viewBox={`0 0 390 ${height}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d={`M0 0 H390 V${height * 0.6} L210 ${tip - 4} Q195 ${tip + 2} 180 ${tip - 4} L0 ${height * 0.6} Z`} fill={theme.flap} />
        <path d={`M18 ${height * 0.57} L186 ${tip - 12} Q195 ${tip - 8} 204 ${tip - 12} L372 ${height * 0.57}`} fill="none" stroke={theme.trim}
          strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {decor}
      <div className="relative">{children}</div>
      <div className="absolute left-1/2 -translate-x-1/2" style={{ top: tip - sealSize * 0.55, filter: 'drop-shadow(0 3px 0 rgba(58,51,44,.2))' }}>
        <Seal size={sealSize} />
      </div>
    </header>
  )
}

// Ornaments that hang along the top edge of a sign.
export function TopDecor({ kind, count = 15 }) {
  if (kind === 'dots') {
    return (
      <div aria-hidden="true" className="absolute inset-x-0 top-3 flex justify-between px-6">
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className="h-1.5 w-1.5 rounded-full bg-surface/70" />
        ))}
      </div>
    )
  }
  if (kind === 'lotus') {
    return (
      <div aria-hidden="true" className="absolute inset-x-0 top-2 flex justify-between px-8">
        {Array.from({ length: 7 }, (_, i) => (
          <svg key={i} width="30" height="22" viewBox="0 0 30 22">
            <path d="M15 20 C 9 16, 8 9, 15 2 C 22 9, 21 16, 15 20 Z" fill="#FFFDF8" opacity=".9" />
            <path d="M15 20 C 8 19, 3 14, 2 8 C 8 9, 12 13, 15 20 Z M15 20 C 22 19, 27 14, 28 8 C 22 9, 18 13, 15 20 Z" fill="#FFFDF8" opacity=".6" />
          </svg>
        ))}
      </div>
    )
  }
  // jasmine garland: beads hanging in a shallow curve
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0 flex h-10 justify-between px-5">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="h-3.5 w-3.5 rounded-full border-[1.5px] border-ink/35"
          style={{ marginTop: 4 + Math.round(16 * Math.sin((i / (count - 1)) * Math.PI)), background: i % 4 === 3 ? '#F3E3B8' : '#FFFDF8' }} />
      ))}
    </div>
  )
}
