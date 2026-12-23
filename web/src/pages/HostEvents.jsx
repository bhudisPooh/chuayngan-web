import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import Layout from '../components/Layout.jsx'
import { pageState } from '../components/PageState.jsx'
import { EVENT_TYPES, themeFor } from '../lib/eventTypes.js'
import { baht, thaiDate } from '../lib/format.js'
import { CONTACT } from './Legal.jsx'
import { api, errorText } from '../lib/api.js'
import { useLoad } from '../lib/useLoad.js'

const field = 'min-h-[50px] w-full rounded-[10px] border-[1.5px] border-line bg-cream px-4 text-[17px] outline-none focus:border-ink focus:bg-surface'
const dialogCls = 'cn-pop m-auto w-[min(92vw,420px)] rounded-[12px] border-[1.5px] border-line bg-surface p-0 text-ink shadow-[0_24px_60px_rgba(42,32,36,.25)] backdrop:bg-ink/40'

// Native <dialog>: focus trap, Escape and backdrop for free.
function useDialog(open) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return ref
}

function EditDialog({ event, onSaved, onClose }) {
  const ref = useDialog(!!event)
  const [form, setForm] = useState({ title: '', date: '' })
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (event) setForm({ title: event.title, date: event.date }) }, [event])
  const valid = form.title.trim() && form.date

  async function save(e) {
    e.preventDefault()
    if (!valid || busy) return
    setBusy(true)
    try {
      const u = await api.updateEvent(event.slug, { title: form.title.trim(), date: form.date })
      onSaved(u)
      toast.success('บันทึกแล้ว')
      onClose()
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog ref={ref} onClose={onClose} onCancel={onClose} aria-labelledby="ed-title"
      onClick={(e) => { if (e.target === ref.current) onClose() }} className={dialogCls}>
      <form onSubmit={save} className="p-6">
        <h2 id="ed-title" className="font-display text-2xl font-semibold">แก้ไขงาน</h2>
        <p className="hint mt-1">ชื่อและวันที่บนป้ายกับหน้าแขกจะเปลี่ยนตาม ป้ายที่พิมพ์ไปแล้ว QR ยังใช้ได้เหมือนเดิม</p>
        <div className="mt-5 space-y-4">
          <div>
            <label className="label" htmlFor="ed-name">ชื่องาน</label>
            <input id="ed-name" className={field} value={form.title} maxLength={120} autoFocus
              onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="ed-date">วันที่</label>
            <input id="ed-date" type="date" className={field} value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
        </div>
        <div className="mt-6 flex gap-2.5">
          <button type="button" onClick={onClose} className="min-h-[48px] flex-1 rounded-xl border-[1.5px] border-ink bg-surface font-semibold hover:bg-sand">ยกเลิก</button>
          <button type="submit" disabled={!valid || busy} className="btn-primary min-h-[48px] flex-1">{busy ? 'กำลังบันทึก…' : 'บันทึก'}</button>
        </div>
      </form>
    </dialog>
  )
}

// Deleting erases the guest book for good, so an event with envelopes in it
// asks the host to type its name first.
function DeleteDialog({ event, onDeleted, onClose }) {
  const ref = useDialog(!!event)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (event) setTyped('') }, [event])
  const hasGifts = (event?.giftCount || 0) > 0
  const ok = !hasGifts || typed.trim() === event?.title.trim()

  async function remove(e) {
    e.preventDefault()
    if (!ok || busy) return
    setBusy(true)
    try {
      await api.deleteEvent(event.slug)
      onDeleted(event)
      toast.success(`ลบ ${event.title} แล้ว`)
      onClose()
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog ref={ref} onClose={onClose} onCancel={onClose} aria-labelledby="dl-title"
      onClick={(e) => { if (e.target === ref.current) onClose() }} className={dialogCls}>
      <form onSubmit={remove} className="p-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F7E4E7]" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 16 16"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" fill="none" stroke="#6A1423" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <h2 id="dl-title" className="mt-4 font-display text-xl font-semibold">ลบงาน “{event?.title}”?</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] text-muted">
          <li>หน้ารับซองและ QR ของงานนี้จะใช้ไม่ได้อีก</li>
          {hasGifts && <li>สมุดซอง {event.giftCount} ซอง ชื่อ คำอวยพร และสลิปจะถูกลบถาวร</li>}
          {event?.paid && event?.plan !== 'free' && (
            <li>
              ค่าบริการขอคืนได้ถ้ายังไม่มีซองโอน{' '}
              <a href={CONTACT.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-maroon underline underline-offset-2">ทักแชต LINE</a> ก่อนลบงาน
            </li>
          )}
          <li>ลบแล้วกู้คืนไม่ได้</li>
        </ul>
        {hasGifts && (
          <div className="mt-4">
            <label className="label text-[15px]" htmlFor="dl-confirm">พิมพ์ชื่องานเพื่อยืนยัน</label>
            <input id="dl-confirm" className={field} value={typed} placeholder={event?.title} autoComplete="off"
              onChange={(e) => setTyped(e.target.value)} />
            {hasGifts && <p className="hint mt-1.5">ถ้ายังต้องการรายชื่อ ส่งออก Excel จากหน้างานก่อนลบ</p>}
          </div>
        )}
        <div className="mt-6 flex gap-2.5">
          <button type="button" autoFocus={!hasGifts} onClick={onClose} className="min-h-[48px] flex-1 rounded-xl border-[1.5px] border-ink bg-surface font-semibold hover:bg-sand">ยกเลิก</button>
          <button type="submit" disabled={!ok || busy}
            className="min-h-[48px] flex-1 rounded-xl bg-maroon-dark font-semibold text-surface hover:bg-maroon disabled:cursor-not-allowed disabled:opacity-45">
            {busy ? 'กำลังลบ…' : 'ลบงาน'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

const iconBtn = 'flex h-10 w-10 items-center justify-center rounded-xl text-muted hover:bg-sand hover:text-ink'

export default function HostEvents() {
  const load = useLoad(() => api.events(), [])
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const wait = pageState(load)
  if (wait) return wait
  const events = load.data

  return (
    <Layout>
      <div className="mx-auto max-w-3xl px-[max(5vw,16px)] py-10">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl font-semibold">งานของฉัน</h1>
          <Link to="/host/new" className="btn-primary no-underline">สร้างงานใหม่</Link>
        </div>
        {events.length === 0 && (
          <div className="card p-10 text-center text-muted">ยังไม่มีงาน สร้างงานแรกแล้วรับป้าย QR ได้ทันที</div>
        )}
        <ul className="space-y-3">
          {events.map((e) => {
            const t = EVENT_TYPES[e.type] || EVENT_TYPES.other
            const theme = themeFor(e)
            return (
              <li key={e.slug} className="card flex items-stretch transition hover:border-ink">
                <Link to={`/host/events/${e.slug}`} className="flex min-w-0 flex-1 items-center gap-4 py-5 pl-5 pr-2 no-underline">
                  <span className="h-12 w-1.5 flex-none rounded-full" style={{ background: theme.flap }} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm text-muted">{t.short} · {thaiDate(e.date)}</div>
                    <h2 className="truncate text-lg font-bold">{e.title}</h2>
                    {e.paid === false && <span className="mt-1 inline-block rounded-full bg-[#F7E4E7] px-2.5 py-0.5 text-xs font-bold text-maroon">รอชำระค่าบริการ</span>}
                  </div>
                  <div className="text-right">
                    <div className="font-display font-semibold text-2xl">{baht(e.total)}</div>
                    <div className="text-sm text-muted">{e.giftCount} ซอง</div>
                  </div>
                </Link>
                <div className="flex flex-none flex-col justify-center gap-0.5 border-l border-line px-1.5">
                  <button type="button" className={iconBtn} onClick={() => setEditing(e)} aria-label={`แก้ไข ${e.title}`} title="แก้ไขชื่อและวันที่">
                    <svg width="17" height="17" viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 2.5l3 3L6 13H3v-3z M9 4l3 3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
                  </button>
                  <button type="button" className={`${iconBtn} hover:text-maroon-dark`} onClick={() => setDeleting(e)} aria-label={`ลบ ${e.title}`} title="ลบงาน">
                    <svg width="17" height="17" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      <EditDialog event={editing} onClose={() => setEditing(null)}
        onSaved={(u) => load.setData((list) => list.map((x) => (x.slug === u.slug ? { ...x, ...u } : x)))} />
      <DeleteDialog event={deleting} onClose={() => setDeleting(null)}
        onDeleted={(d) => load.setData((list) => list.filter((x) => x.slug !== d.slug))} />
    </Layout>
  )
}
