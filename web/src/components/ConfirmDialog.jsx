import { useEffect, useRef } from 'react'

// Small confirm modal. Native <dialog> gives focus trapping, Escape to close and a backdrop.
export default function ConfirmDialog({ open, title, body, confirmText = 'ลบ', cancelText = 'ยกเลิก', onConfirm, onClose }) {
  const ref = useRef(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog ref={ref} onClose={onClose} onCancel={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose() }}
      aria-labelledby="cd-title"
      className="cn-pop m-auto w-[min(92vw,380px)] rounded-[12px] border-[1.5px] border-line bg-surface p-0 text-ink shadow-[0_24px_60px_rgba(42,32,36,.25)] backdrop:bg-ink/40">
      <div className="p-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F7E4E7]" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 16 16"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" fill="none" stroke="#6A1423" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <h2 id="cd-title" className="mt-4 font-display text-xl font-semibold">{title}</h2>
        {body && <p className="mt-1.5 text-muted">{body}</p>}
        <div className="mt-6 flex gap-2.5">
          <button type="button" autoFocus onClick={onClose} className="min-h-[46px] flex-1 rounded-xl border-[1.5px] border-ink bg-surface font-semibold hover:bg-sand">{cancelText}</button>
          <button type="button" onClick={() => { onConfirm(); onClose() }} className="min-h-[46px] flex-1 rounded-xl bg-maroon-dark font-semibold text-surface hover:bg-maroon">{confirmText}</button>
        </div>
      </div>
    </dialog>
  )
}
