import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import toast from 'react-hot-toast'
import Layout from '../components/Layout.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import UpgradeDialog from '../components/UpgradeDialog.jsx'
import { pageState } from '../components/PageState.jsx'
import { EVENT_TYPES, PLANS, planFor, SLIP_KEEP_DAYS, BOOK_KEEP_YEARS } from '../lib/eventTypes.js'
import { baht, thaiDate, thaiTime } from '../lib/format.js'
import { api, errorText } from '../lib/api.js'
import { useLoad } from '../lib/useLoad.js'

// How often the open guest book asks for new envelopes. Only while the tab is
// visible, so a phone in a pocket does not keep the free server awake.
const LIVE_MS = 5000
// The guest book shows the newest envelopes first and grows on request, so a
// 1,000-guest event is still a short page. Search and filters cover every row.
const PAGE = 20
const MORE = 50

// Phones get cards, wider screens a table; only the one in use is rendered.
function useWide() {
  const mq = '(min-width: 640px)'
  const [wide, setWide] = useState(() => window.matchMedia(mq).matches)
  useEffect(() => {
    const m = window.matchMedia(mq)
    const on = () => setWide(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return wide
}

const FILTERS = [['all', 'ทั้งหมด'], ['transfer', 'โอน'], ['cash', 'ซองกระดาษ']]
const TAGS = {
  transfer: { label: 'โอน', cls: 'bg-sage-soft text-sage-dark', dot: 'bg-sage-dark' },
  cash: { label: 'จดเอง', cls: 'bg-[#F5EBD3] text-[#8A6A2E]', dot: 'bg-[#8A6A2E]' },
}

// The server decides which names are past the quota and never sends them;
// this rebuilds the shape the page and UpgradeDialog use from its answer.
function quotaFrom(event, book) {
  const plan = planFor(event)
  return {
    plan,
    used: book.quota.used,
    quota: book.quota.quota ?? Infinity,
    locked: new Set(book.gifts.filter((g) => g.locked).map((g) => g.id)),
    over: book.quota.over,
    near: book.quota.near,
    upgrades: PLANS.filter((p) => p.price > plan.price).map((p) => ({ ...p, diff: p.price - plan.price })),
  }
}

export default function HostDashboard() {
  const { slug } = useParams()
  const nav = useNavigate()
  const load = useLoad(async () => {
    const [event, book] = await Promise.all([api.event(slug), api.guestBook(slug)])
    return { event, book }
  }, [slug])
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [cash, setCash] = useState({ name: '', amount: '' })
  const [newId, setNewId] = useState(null)
  const [pendingDel, setPendingDel] = useState(null)
  const [upgradeOpen, setUpgradeOpen] = useState(false)
  const seen = useRef(null)
  const [limit, setLimit] = useState(PAGE)
  const wide = useWide()
  // A new search or filter starts again from the top of the book.
  useEffect(() => { setLimit(PAGE) }, [q, filter])

  // Live guest book: poll while the page is visible, and right away when the
  // host comes back to the tab. New envelopes get a toast and the highlight.
  const { reload } = load
  useEffect(() => {
    let busy = false
    const tick = async () => {
      if (busy || document.visibilityState !== 'visible') return
      busy = true
      try { await reload() } finally { busy = false }
    }
    const id = setInterval(tick, LIVE_MS)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [reload])

  const gotGifts = load.data?.book.gifts
  useEffect(() => {
    if (!gotGifts) return
    const ids = new Set(gotGifts.map((g) => g.id))
    if (seen.current) {
      const fresh = gotGifts.filter((g) => !seen.current.has(g.id) && g.method === 'transfer')
      if (fresh.length) {
        const last = fresh[fresh.length - 1]
        setNewId(last.id)
        toast.success(fresh.length > 1
          ? `ซองใหม่ ${fresh.length} ซอง`
          : `ซองใหม่${last.name ? ` จาก ${last.name}` : ''} ${baht(last.amount)}`)
      }
    }
    seen.current = ids
  }, [gotGifts])

  const wait = pageState(load)
  if (wait) return wait
  const { event, book } = load.data
  // Newest first, like a guest book you keep writing in.
  const gifts = [...book.gifts].reverse()
  const t = EVENT_TYPES[event.type] || EVENT_TYPES.other
  const guestUrl = `${window.location.origin}/e/${event.slug}`
  const total = book.total
  const transfer = gifts.filter((g) => g.method === 'transfer').reduce((s, g) => s + g.amount, 0)
  const cashSum = total - transfer
  const pct = total ? Math.round((transfer / total) * 100) : 0
  const quota = quotaFrom(event, book)
  const needle = q.trim().toLowerCase()
  // Hidden names must not leak through search either.
  const shown = gifts
    .filter((g) => filter === 'all' || g.method === filter)
    .filter((g) => !needle || (!quota.locked.has(g.id) && g.name.toLowerCase().includes(needle)))
  const visible = shown.slice(0, limit)
  const left = shown.length - visible.length

  async function addCash(e) {
    e.preventDefault()
    const amount = Number(cash.amount)
    if (!cash.name.trim() || !(amount > 0)) return toast.error('ใส่ชื่อและจำนวนเงิน')
    try {
      const row = await api.addCash(slug, { name: cash.name.trim(), amount })
      await load.reload()
      setCash({ name: '', amount: '' })
      setNewId(row.id)
      if (filter === 'transfer') setFilter('all')
      toast.success('บันทึกลงสมุดซองแล้ว')
    } catch (err) {
      toast.error(errorText(err))
    }
  }

  async function del(g) {
    try {
      await api.removeGift(slug, g.id)
      await load.reload()
      toast.success(`ลบ ${g.name} แล้ว`)
    } catch (err) {
      toast.error(errorText(err))
    }
  }

  function exportCsv() {
    if (quota.over) return setUpgradeOpen(true)
    // The server builds the file, so hidden names can never end up in it.
    window.location.assign(api.exportUrl(slug))
  }

  function upgrade(p) {
    nav(`/host/events/${slug}/checkout?upgrade=${p.id}`)
  }

  function copy() {
    navigator.clipboard.writeText(guestUrl)
    toast.success('คัดลอกลิงก์แล้ว')
  }

  return (
    <Layout>
      <div className="mx-auto max-w-[1280px] px-[max(5vw,16px)] pb-14 pt-9">
        <section className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
          <div className="min-w-0 flex-[1_1_420px]">
            <p className="text-[15px] text-muted">{t.ribbon} · {thaiDate(event.date)}{event.venue ? ` · ${event.venue}` : ''}</p>
            <h1 className="mt-1.5 font-display text-[clamp(32px,4vw,44px)] font-semibold leading-tight">{event.title}</h1>
            {/* Current plan, always visible, with a way up when there is one. */}
            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-line bg-surface px-3 py-1 text-[14px]">
                <span aria-hidden="true" className={`h-2 w-2 rounded-full ${quota.plan.price === 0 ? 'bg-muted' : 'bg-gold'}`} />
                <span>แพ็ก<strong>{quota.plan.name}</strong></span>
                <span className="text-muted">· {quota.quota === Infinity ? 'ไม่จำกัดแขก' : `เห็นชื่อ ${quota.quota.toLocaleString('th-TH')} ซองโอน`}</span>
                {event.paid === false && <span className="font-semibold text-maroon-dark">· ยังไม่ชำระ</span>}
              </span>
              {event.paid !== false && quota.upgrades.length > 0 && (
                <button type="button" onClick={() => setUpgradeOpen(true)}
                  aria-label="อัปเกรดแพ็กเกจ"
                  className="min-h-[36px] rounded-full px-1 text-[14px] font-semibold text-maroon-dark underline underline-offset-4 hover:text-ink">
                  อัปเกรด
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to={`/host/events/${slug}/sign`} className="btn-primary no-underline">
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><rect x="2" y="2" width="5" height="5" fill="none" stroke="currentColor" strokeWidth="1.6" /><rect x="11" y="2" width="5" height="5" fill="none" stroke="currentColor" strokeWidth="1.6" /><rect x="2" y="11" width="5" height="5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M11 11h2v2h-2zM14 14h2v2h-2z" fill="currentColor" /></svg>
              ป้าย QR และธีม
            </Link>
            <button className="btn-ghost" onClick={exportCsv}>ส่งออก Excel</button>
          </div>
        </section>

        {event.paid === false && (
          <div role="status" className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[12px] border-[1.5px] border-maroon bg-[#F7E4E7] px-5 py-4">
            <div className="min-w-0 flex-[1_1_320px]">
              <p className="font-bold">ยังไม่ได้ชำระค่าบริการ แขกจึงยังสแกนใส่ซองไม่ได้</p>
              <p className="text-[15px] text-muted">จ่ายครั้งเดียว {baht(planFor(event).price)} แล้วหน้ารับซองเปิดทันที เตรียมป้ายไว้ก่อนได้</p>
            </div>
            <Link to={`/host/events/${slug}/checkout`} className="btn-primary no-underline">ชำระค่าบริการ</Link>
          </div>
        )}

        {quota.near && (
          <div role="status" className={`mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[12px] border-[1.5px] px-5 py-4 ${quota.over ? 'border-maroon bg-[#F7E4E7]' : 'border-[#E5CF9E] bg-[#F8EED6]'}`}>
            <div className="min-w-0 flex-[1_1_320px]">
              <div className="font-semibold">
                {quota.over
                  ? `แขกโอนเกินแพ็ก${quota.plan.name}แล้ว ${quota.locked.size} ซอง`
                  : `ใกล้เต็มแพ็ก${quota.plan.name}แล้ว ${quota.used}/${quota.quota} ซองโอน`}
              </div>
              <div className="text-[15px] text-muted">
                {quota.over
                  ? 'แขกยังใส่ซองได้ตามปกติ และยอดรวมนับครบทุกบาท แต่ชื่อที่เกินจะซ่อนไว้จนกว่าจะอัปเกรด'
                  : 'ไม่ต้องห่วง ถ้าเกินแขกก็ยังใส่ซองได้ตามปกติ อัปเกรดตอนนี้จะได้เห็นชื่อครบตลอดงาน'}
              </div>
            </div>
            <button type="button" onClick={() => setUpgradeOpen(true)} className="btn-primary min-h-[46px]">
              อัปเกรด จ่ายแค่ส่วนต่าง {baht(quota.upgrades[0]?.diff || 0)}
            </button>
          </div>
        )}

        <section className="mt-7 flex flex-wrap gap-6">
          <div className="relative min-w-0 flex-[2_1_440px] overflow-hidden rounded-[12px] bg-maroon px-7 py-6 text-surface">
            <svg aria-hidden="true" viewBox="0 0 300 160" width="300" height="160" className="absolute -right-5 -top-2.5 opacity-20">
              <path d="M0 0 L150 110 L300 0" fill="none" stroke="#FFFFFF" strokeWidth="3" />
              <path d="M20 4 L150 98 L280 4" fill="none" stroke="#F3E3B8" strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" />
            </svg>
            <div className="text-[15px] opacity-90">ยอดรวมในสมุดซอง</div>
            <div className="font-display font-semibold text-[clamp(40px,5vw,56px)] leading-tight">{baht(total)}</div>
            <div className="mt-1.5 text-[15px] opacity-90">ยอดโอนเป็นยอดที่แขกกรอกเอง เทียบกับเงินเข้าบัญชีอีกครั้ง</div>
          </div>
          <div className="card min-w-0 flex-[1_1_220px] p-6">
            <div className="text-[15px] text-muted">จำนวนซอง</div>
            <div className="font-display font-semibold text-[40px] leading-snug">{gifts.length}</div>
            <div className="text-sm text-muted">โอน {quota.used} · ซองกระดาษ {gifts.length - quota.used}</div>
            {quota.quota !== Infinity && (
              <div className="mt-3">
                <div className="h-1.5 overflow-hidden rounded-full bg-sand" role="progressbar" aria-label="ซองโอนที่ใช้ในแพ็กเกจ"
                  aria-valuemin={0} aria-valuemax={quota.quota} aria-valuenow={Math.min(quota.used, quota.quota)}>
                  <div className={`h-full rounded-full ${quota.over ? 'bg-maroon-dark' : quota.near ? 'bg-gold' : 'bg-sage'}`}
                    style={{ width: `${Math.min(100, (quota.used / quota.quota) * 100)}%` }} />
                </div>
                <div className="mt-1.5 text-xs text-muted">แพ็ก{quota.plan.name} {quota.used}/{quota.quota} ซองโอน</div>
              </div>
            )}
          </div>
          <div className="card min-w-0 flex-[1_1_220px] p-6">
            <div className="text-[15px] text-muted">โอน / ซองกระดาษ</div>
            <div className="mt-2.5 flex h-3 overflow-hidden rounded-md bg-sand" role="img" aria-label={`โอน ${pct}% ซองกระดาษ ${100 - pct}%`}>
              <div className="bg-sage" style={{ width: `${pct}%` }} />
              {total > 0 && <div className="w-0.5 bg-surface" />}
              <div className="flex-1 bg-gold" />
            </div>
            <div className="mt-2.5 flex flex-wrap justify-between gap-2 text-[15px]">
              <span><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-[3px] bg-sage" />{baht(transfer)}</span>
              <span><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-[3px] bg-gold" />{baht(cashSum)}</span>
            </div>
          </div>
        </section>

        <div className="mt-6 flex flex-wrap items-start gap-6">
          <section className="card min-w-0 flex-[999_1_640px] overflow-hidden shadow-[0_10px_28px_rgba(42,32,36,.05)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-line px-5 py-[18px] sm:px-6">
              <h2 className="flex items-center gap-2.5 font-display text-2xl font-semibold">
                สมุดซอง
                <span className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-sage-dark" title="ซองใหม่ขึ้นเองโดยไม่ต้องรีเฟรช">
                  <span aria-hidden="true" className="cn-live h-2 w-2 rounded-full bg-sage-dark" />อัปเดตสด
                </span>
              </h2>
              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                <label htmlFor="d-search" className="sr-only">ค้นหาชื่อแขก</label>
                <input id="d-search" placeholder="ค้นหาชื่อแขก" value={q} onChange={(e) => setQ(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl sm:w-[200px] border-[1.5px] border-line bg-cream px-3.5 text-[15px] outline-none focus:border-ink" />
                <div role="group" aria-label="กรองช่องทาง" className="flex rounded-xl bg-sand p-[3px]">
                  {FILTERS.map(([k, label]) => (
                    <button key={k} type="button" onClick={() => setFilter(k)} aria-pressed={filter === k}
                      className={`min-h-[36px] rounded-[9px] px-3.5 text-[15px] ${filter === k ? 'bg-surface font-bold shadow-[0_1px_3px_rgba(42,32,36,.15)]' : 'font-medium'}`}>{label}</button>
                  ))}
                </div>
              </div>
            </div>
            {/* Phones: one card per envelope instead of a sideways-scrolling table. */}
            {!wide && <ul className="divide-y divide-[#EFE9EA]">
              {visible.map((g) => {
                const tag = TAGS[g.method] || TAGS.transfer
                const locked = quota.locked.has(g.id)
                return (
                  <li key={g.id} className={`flex items-start gap-3 px-5 py-3.5 ${g.id === newId ? 'cn-new' : ''}`}>
                    <div className="min-w-0 flex-1">
                      {locked ? (
                        <button type="button" onClick={() => setUpgradeOpen(true)} aria-label="ชื่อถูกซ่อน อัปเกรดเพื่อดู" className="flex items-center gap-2 text-left">
                          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="flex-none text-maroon-dark"><rect x="2.5" y="6" width="9" height="6.5" rx="1.5" fill="currentColor" /><path d="M4.5 6V4.5a2.5 2.5 0 015 0V6" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
                          <span className="select-none font-semibold blur-[5px]" aria-hidden="true">แขกผู้มีเกียรติ</span>
                        </button>
                      ) : (
                        <div className="truncate font-semibold">{g.name}</div>
                      )}
                      {!locked && g.message && <div className="mt-0.5 font-display font-semibold text-[15px] text-[#6B5F63]">{g.message}</div>}
                      <div className="mt-1 flex items-center gap-2 text-[13px] text-muted">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-px text-[12px] font-semibold ${tag.cls}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${tag.dot}`} />{tag.label}
                        </span>
                        {thaiTime(g.createdAt)}
                        {g.hasSlip && <a href={api.slipUrl(slug, g.id)} target="_blank" rel="noreferrer" className="underline underline-offset-2">ดูสลิป</a>}
                      </div>
                    </div>
                    <div className="flex flex-none items-center gap-1">
                      <span className="font-bold tabular-nums">{baht(g.amount)}</span>
                      <button type="button" onClick={() => setPendingDel(locked ? { ...g, name: 'ซองที่ซ่อนไว้' } : g)} aria-label={locked ? 'ลบซองที่ซ่อนไว้' : `ลบ ${g.name}`}
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-sand hover:text-maroon-dark">
                        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>}
            {wide && <div className="relative overflow-x-auto">
              <table className="w-full min-w-[640px] table-fixed border-separate border-spacing-0">
                <thead>
                  <tr className="text-left text-[13px] font-semibold text-muted">
                    <th scope="col" className="w-[32%] border-b border-line px-6 py-3 font-semibold">ชื่อ</th>
                    <th scope="col" className="w-[34%] border-b border-line px-3 py-3 font-semibold">คำอวยพร</th>
                    <th scope="col" className="w-[14%] border-b border-line px-3 py-3 font-semibold">ช่องทาง</th>
                    <th scope="col" className="w-[14%] border-b border-line px-3 py-3 text-right font-semibold">จำนวน</th>
                    <th scope="col" className="w-[6%] border-b border-line px-3 py-3"><span className="sr-only">ลบ</span></th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((g) => {
                    const tag = TAGS[g.method] || TAGS.transfer
                    // Locked rows never put the real name or wish in the page, only a blurred stand-in.
                    const locked = quota.locked.has(g.id)
                    return (
                      <tr key={g.id} className={`group hover:bg-[#FBF9F9] ${g.id === newId ? 'cn-new' : ''}`}>
                        <th scope="row" className="border-b border-[#EFE9EA] px-6 py-3.5 text-left font-normal">
                          {locked ? (
                            <button type="button" onClick={() => setUpgradeOpen(true)} aria-label="ชื่อถูกซ่อน อัปเกรดเพื่อดู" className="flex items-center gap-2 text-left">
                              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="flex-none text-maroon-dark"><rect x="2.5" y="6" width="9" height="6.5" rx="1.5" fill="currentColor" /><path d="M4.5 6V4.5a2.5 2.5 0 015 0V6" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
                              <span className="select-none font-semibold blur-[5px]" aria-hidden="true">แขกผู้มีเกียรติ</span>                            </button>
                          ) : (
                            <div className="font-semibold">{g.name}</div>
                          )}
                          <div className="text-[13px] text-muted">
                            {thaiTime(g.createdAt)}
                            {g.hasSlip && <> · <a href={api.slipUrl(slug, g.id)} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">ดูสลิป</a></>}
                          </div>
                        </th>
                        <td className="border-b border-[#EFE9EA] px-3 py-3.5 font-display font-semibold text-[15px] text-[#6B5F63]">
                          {locked ? <span className="select-none blur-[5px]" aria-hidden="true">ขอให้มีความสุขมาก ๆ</span> : (g.message || '-')}
                        </td>
                        <td className="border-b border-[#EFE9EA] px-3 py-3.5">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${tag.cls}`}>
                            <span className={`h-[7px] w-[7px] rounded-full ${tag.dot}`} />{tag.label}
                          </span>
                        </td>
                        <td className="border-b border-[#EFE9EA] px-3 py-3.5 text-right font-bold tabular-nums">{baht(g.amount)}</td>
                        <td className="border-b border-[#EFE9EA] px-3 py-3.5 text-right">
                          <button type="button" onClick={() => setPendingDel(locked ? { ...g, name: 'ซองที่ซ่อนไว้' } : g)} aria-label={locked ? 'ลบซองที่ซ่อนไว้' : `ลบ ${g.name}`}
                            className="rounded-lg p-1.5 text-muted opacity-60 hover:bg-sand hover:text-maroon-dark group-hover:opacity-100">
                            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>}
            {shown.length === 0 && (
              <p className="px-6 py-10 text-center text-muted">{gifts.length ? 'ไม่พบชื่อนี้ในสมุดซอง' : 'ยังไม่มีใครใส่ซอง ลองส่งลิงก์ให้แขกดูก่อน'}</p>
            )}
            {left > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 border-t border-line px-5 py-4">
                <button type="button" onClick={() => setLimit((n) => n + MORE)} className="btn-ghost min-h-[44px]">
                  ดูเพิ่มอีก {Math.min(MORE, left)} ซอง
                </button>
                {left > MORE && (
                  <button type="button" onClick={() => setLimit(shown.length)} className="min-h-[44px] px-3 text-[15px] text-muted underline underline-offset-2 hover:text-ink">
                    ดูทั้งหมด
                  </button>
                )}
              </div>
            )}
            <div className="border-t border-line px-6 py-3 text-[13px] text-muted">
              แสดง {visible.length.toLocaleString('th-TH')} จาก {shown.length.toLocaleString('th-TH')} ซอง{shown.length !== gifts.length ? ` (ทั้งหมด ${gifts.length.toLocaleString('th-TH')})` : ''}
              {left > 0 && ' · ค้นหาชื่อได้จากทุกซอง'}
              <span className="block">รูปสลิปเก็บไว้ {SLIP_KEEP_DAYS} วันหลังวันงาน แล้วลบอัตโนมัติ ส่วนชื่อและยอดเก็บไว้ {BOOK_KEEP_YEARS} ปี ส่งออก Excel เก็บไว้ก่อนได้</span>
            </div>
          </section>

          <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-6">
            <form onSubmit={addCash} className="card flex flex-col gap-3 p-[22px]">
              <div>
                <h2 className="font-display text-xl font-semibold">จดซองกระดาษ</h2>
                <p className="hint">แกะซองแล้วจดไว้ที่นี่ รวมยอดให้ในสมุดเดียวกัน</p>
              </div>
              <div>
                <label htmlFor="d-cname" className="mb-1 block text-sm font-semibold">ชื่อหน้าซอง</label>
                <input id="d-cname" placeholder="เช่น น้าหน่อย" value={cash.name} onChange={(e) => setCash({ ...cash, name: e.target.value })}
                  className="min-h-[46px] w-full rounded-xl border-[1.5px] border-line bg-cream px-3.5 outline-none focus:border-ink" />
              </div>
              <div>
                <label htmlFor="d-camt" className="mb-1 block text-sm font-semibold">จำนวนเงิน (บาท)</label>
                <input id="d-camt" inputMode="numeric" placeholder="500" value={cash.amount} onChange={(e) => setCash({ ...cash, amount: e.target.value.replace(/[^0-9]/g, '') })}
                  className="min-h-[46px] w-full rounded-xl border-[1.5px] border-line bg-cream px-3.5 outline-none focus:border-ink" />
              </div>
              <button type="submit" className="btn-dark min-h-[46px] rounded-xl">บันทึกลงสมุดซอง</button>
            </form>

            <div className="rounded-[12px] bg-sand p-[22px]">
              <h2 className="font-display text-xl font-semibold">ลิงก์สำหรับแขก</h2>
              <div className="mt-2.5 flex items-center gap-3.5">
                <div className="flex-none rounded-[10px] bg-white p-1.5"><QRCodeSVG value={guestUrl} size={72} fgColor="#2A2024" /></div>
                <a href={`/e/${slug}`} target="_blank" rel="noreferrer" className="min-w-0 break-all rounded-[10px] bg-surface px-3 py-2 text-sm">{guestUrl.replace(/^https?:\/\//, '')}</a>
              </div>
              <div className="mt-3.5 flex gap-2">
                <button type="button" onClick={copy} className="min-h-[44px] flex-1 rounded-xl border-[1.5px] border-ink bg-surface font-semibold">คัดลอกลิงก์</button>
                <a href={`https://line.me/R/msg/text/?${encodeURIComponent(`${event.title} ใส่ซองได้ที่ ${guestUrl}`)}`} target="_blank" rel="noreferrer"
                  className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-sage font-semibold text-surface no-underline">ส่งเข้า LINE</a>
              </div>
            </div>
          </aside>
        </div>
      </div>
      <ConfirmDialog
        open={!!pendingDel}
        title="ลบออกจากสมุดซอง?"
        body={pendingDel && `${pendingDel.name} · ${baht(pendingDel.amount)} จะถูกลบออก และยอดรวมจะลดลงตาม`}
        confirmText="ลบรายการ"
        onConfirm={() => del(pendingDel)}
        onClose={() => setPendingDel(null)}
      />
      {quota.upgrades.length > 0 && (
        <UpgradeDialog open={upgradeOpen} status={quota} onUpgrade={upgrade} onClose={() => setUpgradeOpen(false)} />
      )}
    </Layout>
  )
}
