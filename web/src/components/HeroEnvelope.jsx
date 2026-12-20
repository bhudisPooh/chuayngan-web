import { useEffect, useRef, useState } from 'react'
import { SealFlower } from './Logo.jsx'

const W = 628
const H = 600

const ROWS = [
  { name: 'ป้าแดง (ข้างบ้าน)', v: 1000 },
  { name: 'ทีมบัญชี บริษัท ก', v: 3000 },
  { name: 'ลุงสมชาย (ซองกระดาษ)', v: 2000 },
  { name: 'เพื่อนมหาลัย รุ่น 54', v: 5400 },
]
const TOASTS = [
  { name: 'ป้าแดง', amt: '฿1,000', d: 0 },
  { name: 'น้องเมย์', amt: '฿500', d: 0.6 },
  { name: 'ทีมบัญชี', amt: '฿3,000', d: 1.2 },
]
const JASMINE = [16, 18, 18, 20, 20, 22, 22]
const fmt = (v) => '฿' + v.toLocaleString('en-US')

function useReducedMotion() {
  const [rm, setRm] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setRm(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return rm
}

// Scales the fixed-size drawing down to whatever width its column has.
function useFitScale(ref) {
  const [s, setS] = useState(1)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setS(Math.min(1, e.contentRect.width / W)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return s
}

// The landing page's big envelope: tap it and the flap folds up, the guest book slides out
// and names drop in one by one. Tap again to close it in reverse.
export default function HeroEnvelope() {
  const box = useRef(null)
  const scale = useFitScale(box)
  const still = useReducedMotion()
  const [open, setOpen] = useState(false)
  const [rest, setRest] = useState(true)
  const [n, setN] = useState(0)
  const timers = useRef([])

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  useEffect(() => clear, [])

  function toggle() {
    clear()
    if (open) {
      setOpen(false)
      timers.current.push(setTimeout(() => { setN(0); setRest(true) }, still ? 0 : 1100))
      return
    }
    setOpen(true)
    setRest(false)
    if (still) return setN(ROWS.length)
    setN(0)
    ROWS.forEach((_, i) => timers.current.push(setTimeout(() => setN(i + 1), 1050 + i * 450)))
  }

  const rows = ROWS.slice(0, n)
  const sum = rows.reduce((s, r) => s + r.v, 0)
  const idle = !open && rest

  return (
    <div ref={box} className="w-full" style={{ height: H * scale }}>
      <div className="relative origin-top-left" style={{ width: W, height: H, transform: `scale(${scale})` }}>
        <div aria-hidden="true" className="cn-deco pointer-events-none absolute inset-0 z-[3]"
          style={{ opacity: idle ? 1 : 0, transform: `translateY(${idle ? 0 : -8}px)` }}>
          <div className="absolute left-0 top-6">
            <div className="-rotate-[4deg] font-hand text-2xl text-clay">แตะซองดูสิ</div>
            <svg width="150" height="130" viewBox="0 0 150 130" className="ml-[30px]">
              <path d="M10 6 C 40 30, 90 40, 120 118" fill="none" stroke="#C8684F" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M104 104 L121 120 L128 98" fill="none" stroke="#C8684F" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="absolute right-0 top-0 z-[1] flex w-[280px] flex-col gap-2.5">
            {TOASTS.map((t) => (
              <div key={t.name} className="cn-toast flex items-center gap-3 border-2 border-ink bg-surface px-3.5 py-2.5 shadow-[0_8px_20px_rgba(58,51,44,.10)]"
                style={{ animationDelay: `${t.d}s` }}>
                <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-sage">
                  <svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 7.5l3 3 7-7" fill="none" stroke="#FFFDF8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
                <span className="min-w-0 flex-1 text-[15px] leading-tight"><strong>{t.name}</strong><br /><span className="text-muted">ใส่ซองแล้ว</span></span>
                <span className="text-lg font-bold">{t.amt}</span>
              </div>
            ))}
          </div>
        </div>

        <button type="button" onClick={toggle} aria-expanded={open} aria-label={open ? 'ปิดซอง' : 'เปิดซองดูสมุดซอง'}
          className="cn-env absolute inset-0 z-[2] border-0 bg-transparent p-0">
          <div aria-hidden="true" className="absolute bottom-[-22px] left-10 right-10 h-[26px] rounded-[50%] bg-ink/15 blur-[8px]" />
          <div className="cn-lift absolute inset-0" style={{ perspective: 1600 }}>
            <svg aria-hidden="true" viewBox="0 0 628 400" className="absolute bottom-0 left-0 z-0" width="628" height="400">
              <rect x="1.5" y="1.5" width="625" height="397" rx="12" fill="#8E4A3A" stroke="#3A332C" strokeWidth="3" />
              <rect x="18" y="16" width="592" height="300" rx="6" fill="#F6EBD6" />
            </svg>

            <div className="cn-sheet absolute left-[52px] right-[52px] top-[214px] z-[3] h-[372px] rounded-md border-2 border-ink bg-surface px-[26px] py-[22px] text-left shadow-[0_10px_24px_rgba(58,51,44,.12)]"
              style={{ transform: `translateY(${open ? -270 : 0}px)`, transitionDelay: `${open ? 0.35 : 0}s` }}>
              <div className="-mx-[26px] -mt-[22px] mb-4 h-1.5 rounded-t bg-clay" />
              <div className="flex items-baseline justify-between">
                <span className="font-display text-2xl">สมุดซอง</span>
                <span className="text-[34px] font-bold">{fmt(sum)}</span>
              </div>
              <div className="mt-2 border-t-2 border-ink">
                {rows.map((r) => (
                  <div key={r.name} className="cn-row flex justify-between border-b border-dashed border-[#D8CFBF] py-2 text-[17px]">
                    <span>{r.name}</span><strong>{fmt(r.v)}</strong>
                  </div>
                ))}
              </div>
            </div>

            <svg aria-hidden="true" viewBox="0 0 628 400" width="628" height="400" className="pointer-events-none absolute bottom-0 left-0 z-[5]">
              <path d="M1.5 1.5 L296 212 Q314 225 332 212 L626.5 1.5 L626.5 386 Q626.5 398.5 614 398.5 L14 398.5 Q1.5 398.5 1.5 386 Z" fill="#C8684F" />
              <path d="M1.5 1.5 L296 212 Q314 225 332 212 L626.5 1.5" fill="none" stroke="#A9543F" strokeWidth="2" opacity=".5" transform="translate(0 5)" />
              <path d="M8 396 L290 200 Q314 184 338 200 L620 396 Z" fill="#BB5E47" />
              <path d="M14 392 L290 200 Q314 184 338 200 L614 392" fill="none" stroke="#E9A592" strokeWidth="2" opacity=".45" />
              <path d="M70 380 L300 220 Q314 211 328 220 L558 380" fill="none" stroke="#D9B572" strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" />
              <path d="M1.5 1.5 L296 212 Q314 225 332 212 L626.5 1.5 L626.5 386 Q626.5 398.5 614 398.5 L14 398.5 Q1.5 398.5 1.5 386 Z" fill="none" stroke="#3A332C" strokeWidth="3" strokeLinejoin="round" />
            </svg>

            <div className="cn-flap absolute left-0 top-[200px] h-[236px] w-[628px]"
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${open ? 180 : 0}deg)`,
                transitionDelay: `${open ? 0 : 0.45}s, ${open ? 0.3 : 0.75}s`,
                zIndex: open ? 1 : 6,
              }}>
              <div className="absolute inset-0 [backface-visibility:hidden]" style={{ filter: 'drop-shadow(0 6px 0 rgba(58,51,44,.14))' }}>
                <svg aria-hidden="true" viewBox="0 0 628 236" width="628" height="236" className="absolute inset-0">
                  <path d="M1.5 1.5 L292 214 Q314 230 336 214 L626.5 1.5 Z" fill="#D27860" stroke="#3A332C" strokeWidth="3" strokeLinejoin="round" />
                  <path d="M48 6 L300 192 Q314 202 328 192 L580 6" fill="none" stroke="#D9B572" strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" />
                </svg>
                <div className="cn-seal absolute left-[270px] top-[176px] h-[88px] w-[88px]"
                  style={{ opacity: open ? 0 : 1, transform: `scale(${open ? 0.6 : 1})`, filter: 'drop-shadow(0 3px 0 rgba(58,51,44,.25))' }}>
                  <svg viewBox="0 0 88 88" width="88" height="88" aria-hidden="true">
                    <circle cx="44" cy="44" r="38" fill="#DDBB7A" stroke="#DDBB7A" strokeWidth="10" strokeDasharray="7 5" strokeLinecap="round" />
                    <circle cx="44" cy="44" r="30" fill="none" stroke="#B08A4A" strokeWidth="2" />
                    <g transform="translate(44 44) scale(1.43) translate(-32 -32)"><SealFlower /></g>
                  </svg>
                </div>
              </div>
              <svg aria-hidden="true" viewBox="0 0 628 236" width="628" height="236" className="absolute inset-0 [backface-visibility:hidden]" style={{ transform: 'rotateX(180deg)' }}>
                <defs><pattern id="cn-liner" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="1.6" fill="#D9BFA0" /></pattern></defs>
                <g transform="translate(0 236) scale(1 -1)">
                  <path d="M1.5 1.5 L292 214 Q314 230 336 214 L626.5 1.5 Z" fill="#F6EBD6" stroke="#3A332C" strokeWidth="3" strokeLinejoin="round" />
                  <path d="M24 10 L296 204 Q314 216 332 204 L604 10 Z" fill="url(#cn-liner)" />
                </g>
              </svg>
            </div>

            <div aria-hidden="true" className="cn-garland absolute left-[22px] top-[198px] z-[7] flex w-9 flex-col items-center">
              {JASMINE.map((w, i) => (
                <div key={i} className="-mt-[3px] rounded-full border-2 border-ink" style={{ width: w, height: w, background: i % 3 === 2 ? '#F3E3B8' : '#FFFFFF' }} />
              ))}
              <div className="-mt-0.5 h-7 w-7 rounded-full border-2 border-ink bg-gold" />
              <div className="h-0 w-0 border-x-[11px] border-t-[30px] border-x-transparent border-t-sage" />
            </div>
          </div>
        </button>
      </div>
    </div>
  )
}
