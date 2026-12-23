import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { shrinkPhoto } from '../lib/image.js'

// Photo sizes per frame and count, kept small enough that the QR stays big on A5.
const SIZES = {
  polaroid: { 1: [230, 118], 2: [170, 122], 3: [130, 118], 4: [100, 110] },
  round: { 1: [150, 150], 2: [140, 140], 3: [124, 124], 4: [104, 104] },
  memorial: { 1: [112, 140] },
}
const TILT = [-4, 3, -2.5, 4]

function Tape() {
  return <span aria-hidden="true" className="absolute -top-2.5 left-1/2 h-5 w-14 -translate-x-1/2 rotate-[-3deg] bg-[#F3E3B8]/80 shadow-[0_1px_2px_rgba(42,32,36,.12)]" />
}

function Ribbon() {
  // Black mourning ribbon tied across the top-right corner.
  return (
    <svg aria-hidden="true" width="46" height="46" viewBox="0 0 46 46" className="absolute -right-1.5 -top-1.5">
      <path d="M8 0 H22 L46 24 V38 Z" fill="#2B2724" />
      <path d="M30 8 l8 -6 M38 16 l6 -8" stroke="#2B2724" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

// The photos as printed on the sign.
export function SignPhotos({ photos, frame }) {
  if (!photos?.length) return null
  const kind = SIZES[frame] ? frame : 'polaroid'
  const list = kind === 'memorial' ? photos.slice(0, 1) : photos.slice(0, 4)
  const [w, h] = SIZES[kind][list.length] || SIZES[kind][1]

  return (
    <div className="flex items-center justify-center" aria-label={`รูปบนป้าย ${list.length} รูป`} role="img">
      {list.map((p, i) => {
        const img = (
          <img src={p.src} alt="" draggable="false" className="block object-cover"
            style={{ width: w, height: h, objectPosition: `${p.x}% ${p.y}%`, borderRadius: kind === 'round' ? '50%' : 2 }} />
        )
        if (kind === 'round') {
          return (
            <div key={p.id} className="rounded-full bg-[#DDBB7A] p-[5px] shadow-[0_8px_18px_rgba(42,32,36,.16)]" style={{ marginLeft: i ? -10 : 0, zIndex: 4 - i }}>
              <div className="rounded-full bg-surface p-[3px]">{img}</div>
            </div>
          )
        }
        if (kind === 'memorial') {
          return (
            <div key={p.id} className="relative border-2 border-[#5E6670] bg-white p-1.5 shadow-[0_8px_18px_rgba(42,32,36,.14)]">
              {img}
              <Ribbon />
            </div>
          )
        }
        return (
          <div key={p.id} className="relative bg-white px-2 pb-[22px] pt-2 shadow-[0_8px_18px_rgba(42,32,36,.18)]"
            style={{ transform: `rotate(${list.length === 1 ? -2 : TILT[i]}deg)`, marginLeft: i ? -8 : 0, zIndex: 4 - i }}>
            {img}
            <Tape />
          </div>
        )
      })}
    </div>
  )
}

// Thumbnail the host drags to choose which part of the photo shows.
function FocusThumb({ photo, onMove, onCommit, onRemove, index }) {
  const box = useRef(null)
  const drag = useRef(null)
  const [pos, setPos] = useState({ x: photo.x, y: photo.y })

  function down(e) {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { sx: e.clientX, sy: e.clientY, x: pos.x, y: pos.y }
  }
  function move(e) {
    if (!drag.current) return
    const r = box.current.getBoundingClientRect()
    const clamp = (v) => Math.max(0, Math.min(100, v))
    const next = {
      x: clamp(drag.current.x - ((e.clientX - drag.current.sx) / r.width) * 150),
      y: clamp(drag.current.y - ((e.clientY - drag.current.sy) / r.height) * 150),
    }
    setPos(next)
    onMove(next)
  }
  function up() {
    if (!drag.current) return
    drag.current = null
    onCommit(pos)
  }
  function key(e) {
    const step = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]
    if (!step) return
    e.preventDefault()
    const next = { x: Math.max(0, Math.min(100, pos.x + step[0])), y: Math.max(0, Math.min(100, pos.y + step[1])) }
    setPos(next)
    onCommit(next)
  }

  return (
    <li className="relative">
      <div ref={box} tabIndex={0} role="slider" aria-label={`จัดตำแหน่งรูปที่ ${index + 1} ลากหรือกดลูกศร`}
        aria-valuetext={`แนวนอน ${Math.round(pos.x)}% แนวตั้ง ${Math.round(pos.y)}%`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
        className="aspect-square cursor-grab touch-none overflow-hidden rounded-[12px] border-[1.5px] border-line bg-sand outline-none focus-visible:ring-2 focus-visible:ring-maroon active:cursor-grabbing">
        <img src={photo.src} alt="" draggable="false" className="h-full w-full select-none object-cover" style={{ objectPosition: `${pos.x}% ${pos.y}%` }} />
      </div>
      <button type="button" onClick={onRemove} aria-label={`ลบรูปที่ ${index + 1}`}
        className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-line bg-surface text-muted shadow-sm hover:text-maroon-dark">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
      </button>
    </li>
  )
}

// Side panel on the sign page: add, arrange and remove photos.
export function PhotoPanel({ photos, limit, maxForType, planName, isFuneral, slug, onChange, onPreview }) {
  const [busy, setBusy] = useState(false)
  const room = limit - photos.length

  async function add(e) {
    const files = [...(e.target.files || [])]
    e.target.value = ''
    if (!files.length) return
    if (files.length > room) toast(`ใส่ได้อีก ${room} รูป ใช้ ${room} รูปแรก`)
    setBusy(true)
    try {
      const added = []
      for (const f of files.slice(0, room)) {
        try {
          added.push({ id: Math.random().toString(36).slice(2, 9), src: await shrinkPhoto(f), x: 50, y: 50 })
        } catch {
          toast.error(`เปิดรูป ${f.name} ไม่ได้`)
        }
      }
      if (added.length) onChange([...photos, ...added])
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="no-print card w-full max-w-[340px] p-6">
      <h2 className="font-display text-2xl font-semibold">รูปบนป้าย</h2>
      <p className="hint mt-1">
        {limit === 0 ? `แพ็ก${planName}ยังใส่รูปบนป้ายไม่ได้` : isFuneral ? 'งานศพใส่รูปได้ 1 รูป จัดกรอบเรียบพร้อมโบว์ดำ' : `ใส่ได้ ${limit} รูป เราจัดกรอบให้ตามประเภทงาน`}
      </p>

      {photos.length > 0 && (
        <>
          <ul className="mt-4 grid grid-cols-2 gap-3">
            {photos.map((p, i) => (
              <FocusThumb key={p.id} photo={p} index={i}
                onMove={(pos) => onPreview(photos.map((q) => (q.id === p.id ? { ...q, ...pos } : q)))}
                onCommit={(pos) => onChange(photos.map((q) => (q.id === p.id ? { ...q, ...pos } : q)))}
                onRemove={() => onChange(photos.filter((q) => q.id !== p.id))} />
            ))}
          </ul>
          <p className="hint mt-2">ลากในรูปเพื่อเลือกส่วนที่จะโชว์</p>
        </>
      )}

      {room > 0 && (
        <label className={`mt-4 flex min-h-[52px] cursor-pointer items-center justify-center gap-2 rounded-[14px] border-2 border-dashed border-[#D9C9CC] bg-cream font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-maroon ${busy ? 'opacity-60' : 'hover:bg-sand'}`}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" stroke="#6A1423" strokeWidth="2.2" strokeLinecap="round" /></svg>
          {busy ? 'กำลังย่อรูป…' : photos.length ? `เพิ่มรูป (อีก ${room})` : 'เลือกรูปจากเครื่อง'}
          <input type="file" accept="image/*" multiple={room > 1} className="sr-only" disabled={busy} onChange={add} />
        </label>
      )}

      {maxForType > limit && (
        <p className="mt-3 rounded-[10px] bg-[#F8EED6] px-3 py-2 text-sm">
          {limit === 0 ? `อยากใส่รูปบนป้าย (ได้ถึง ${maxForType} รูป)` : `แพ็ก${planName}ใส่ได้ ${limit} รูป อยากใส่ถึง ${maxForType} รูป`}{' '}
          <Link to={`/host/events/${slug}`} className="font-semibold text-maroon underline underline-offset-2">อัปเกรดที่สมุดซอง</Link>
        </p>
      )}
      <p className="mt-3 text-xs text-muted">รูปใช้เฉพาะป้ายของงานนี้ ลบออกได้ทุกเมื่อ</p>
    </section>
  )
}
