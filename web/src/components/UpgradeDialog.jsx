import { useEffect, useRef, useState } from 'react'
import { baht } from '../lib/format.js'

// Pay-the-difference upgrade. Shows only plans above the current one.
export default function UpgradeDialog({ open, status, onUpgrade, onClose }) {
  const ref = useRef(null)
  const [pick, setPick] = useState(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) { setPick(status.upgrades[0]?.id || null); d.showModal() }
    if (!open && d.open) d.close()
  }, [open, status])

  const chosen = status.upgrades.find((p) => p.id === pick)

  return (
    <dialog ref={ref} onClose={onClose} onCancel={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose() }}
      aria-labelledby="ug-title"
      className="cn-pop m-auto w-[min(92vw,440px)] rounded-[12px] border-[1.5px] border-line bg-surface p-0 text-ink shadow-[0_24px_60px_rgba(42,32,36,.25)] backdrop:bg-ink/40">
      <div className="p-6">
        <h2 id="ug-title" className="font-display text-2xl font-semibold">อัปเกรดแพ็กเกจ</h2>
        <p className="mt-1.5 text-muted">
          ตอนนี้ใช้แพ็ก{status.plan.name} มีซองโอน {status.used} ซอง
          {status.over ? ` เกินโควตา ${status.locked.size} ซอง` : ''} จ่ายแค่ส่วนต่าง แล้วดูรายชื่อได้ครบทุกคน
        </p>
        <fieldset className="mt-5 flex flex-col gap-2.5">
          <legend className="sr-only">เลือกแพ็กเกจ</legend>
          {status.upgrades.map((p) => {
            const on = p.id === pick
            const fits = p.quota >= status.used
            return (
              <label key={p.id} className={`flex cursor-pointer items-center gap-3 rounded-[10px] border-2 p-3.5 ${on ? 'border-maroon bg-cream' : 'border-line'}`}>
                <input type="radio" name="upgrade" value={p.id} checked={on} onChange={() => setPick(p.id)} className="sr-only" />
                <span className={`flex h-5 w-5 flex-none items-center justify-center rounded-full border-2 ${on ? 'border-maroon' : 'border-line'}`} aria-hidden="true">
                  {on && <span className="h-2.5 w-2.5 rounded-full bg-maroon" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{p.name}</span>
                  <span className={`block text-sm ${fits ? 'text-muted' : 'text-maroon-dark'}`}>{p.guests}{fits ? '' : ' · ยังไม่พอกับแขกตอนนี้'}</span>
                </span>
                <span className="text-right">
                  <span className="block font-display font-semibold text-xl">+{baht(p.diff)}</span>
                  {p.diff !== p.price && <span className="block text-xs text-muted">จากราคาเต็ม {baht(p.price)}</span>}
                </span>
              </label>
            )
          })}
        </fieldset>
        <div className="mt-6 flex gap-2.5">
          <button type="button" onClick={onClose} className="min-h-[48px] flex-1 rounded-xl border-[1.5px] border-ink bg-surface font-semibold hover:bg-sand">ไว้ทีหลัง</button>
          <button type="button" disabled={!chosen} onClick={() => { onUpgrade(chosen); onClose() }}
            className="min-h-[48px] flex-[1.4] rounded-xl bg-maroon font-semibold text-surface hover:bg-maroon-dark disabled:opacity-50">
            {chosen ? `จ่าย ${baht(chosen.diff)} อัปเกรดเลย` : 'อัปเกรด'}
          </button>
        </div>
        <p className="mt-3 text-center text-xs text-muted">ไปหน้าชำระเงินต่อ</p>
      </div>
    </dialog>
  )
}
