import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import toast from 'react-hot-toast'
import { api, errorText } from '../lib/api.js'
import { useLoad } from '../lib/useLoad.js'
import { shrinkPhoto } from '../lib/image.js'
import { pageState } from '../components/PageState.jsx'
import { EVENT_TYPES, themeFor } from '../lib/eventTypes.js'
import { promptpayPayload, maskPromptpay } from '../lib/promptpay.js'
import { baht, thaiDate } from '../lib/format.js'
import FlapHeader from '../components/FlapHeader.jsx'
import { Seal } from '../components/Logo.jsx'
import { LegalLinks } from '../components/Layout.jsx'

const AMOUNTS = [100, 300, 500, 1000, 2000, 5000]

// /e/demo: anyone can walk through the guest flow. Nothing is sent, saved or payable.
const DEMO = { slug: 'demo', type: 'wedding', title: 'งานแต่ง ต้น & ฝน', hosts: 'ต้น & ฝน', date: '2027-02-14', venue: 'งานตัวอย่าง', open: true }
const DEMO_BOOK = [['น้องเมย์', 'สุขสันต์วันแต่งงาน', 500], ['ลุงสมชาย', '', 2000]]

function DemoBook({ name, message, amount }) {
  const rows = [[name.trim(), message.trim(), amount], ...DEMO_BOOK]
  return (
    <div className="mt-3 w-full text-left">
      <h3 className="text-center text-lg font-semibold">เจ้าภาพเห็นแบบนี้ทันที</h3>
      <div className="mt-3 rounded-[12px] border border-line bg-surface px-4">
        <div className="flex items-baseline justify-between border-b border-line py-3">
          <span className="font-semibold">สมุดซอง</span>
          <span>รวม <strong className="text-maroon">{baht(rows.reduce((s, r) => s + r[2], 0))}</strong></span>
        </div>
        <ul className="divide-y divide-line">
          {rows.map(([n, m, a], i) => (
            <li key={i} className="flex items-start justify-between gap-3 py-3">
              <span className="min-w-0 break-words"><strong>{n}</strong>{i === 0 && ' (คุณ)'}{m && <span className="block text-[15px] text-muted">{m}</span>}</span>
              <strong className="flex-none">{baht(a)}</strong>
            </li>
          ))}
        </ul>
      </div>
      <Link to="/host/new?plan=free" className="btn-primary mt-5 min-h-[60px] w-full text-xl no-underline">สร้างของงานคุณ ฟรี</Link>
      <Link to="/" className="mt-2 flex min-h-[44px] items-center justify-center text-maroon underline underline-offset-4">ดูรายละเอียดและราคา</Link>
    </div>
  )
}

function Check({ size = 20, fill = '#6E9A7E' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="9" fill={fill} />
      <path d="M5.5 10.5l3 3 6-6.5" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function BackBtn({ onClick }) {
  return (
    <button type="button" onClick={onClick} aria-label="ย้อนกลับ"
      className="h-[60px] w-[60px] flex-none rounded-[10px] border-2 border-ink bg-transparent text-2xl">‹</button>
  )
}

// Guest flow, mobile first and large type: 1 name+wish → 2 pay → 3 slip → done.
export default function GuestPage({ demo = false }) {
  const { slug } = useParams()
  const load = useLoad(() => (demo ? Promise.resolve(DEMO) : api.publicEvent(slug)), [slug, demo])
  const [step, setStep] = useState(1)
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [amount, setAmount] = useState('')
  const [slip, setSlip] = useState(null)
  const [sending, setSending] = useState(false)

  const wait = pageState(load, { bare: true })
  if (wait) return wait
  const event = load.data
  const t = EVENT_TYPES[event.type] || EVENT_TYPES.other
  const theme = themeFor(event)
  // Not paid yet: the host made the event but the service fee is still due.
  if (!event.open) {
    return (
      <div className="min-h-screen bg-cream text-[17px]">
        <div className="mx-auto max-w-[480px]">
          <FlapHeader theme={theme} height={200}>
            <div className="px-6 pt-[22px] text-center text-surface">
              <div className="text-sm tracking-wide opacity-90">{t.ribbon} · {thaiDate(event.date)}</div>
              <h1 className="mt-1 font-display text-[clamp(30px,9vw,40px)] font-semibold leading-tight">{event.hosts || event.title}</h1>
            </div>
          </FlapHeader>
          <section className="px-6 pt-14 text-center">
            <h2 className="font-display text-[28px] font-semibold">ยังไม่เปิดรับซอง</h2>
            <p className="mt-2 text-muted">เจ้าภาพกำลังเตรียมหน้ารับซองนี้อยู่ ลองสแกนใหม่อีกครั้งภายหลัง</p>
          </section>
        </div>
      </div>
    )
  }
  const amt = Number(amount) || 0
  const payload = demo ? null : promptpayPayload(event.promptpay, amt)

  async function onSlip(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('กรุณาเลือกรูปสลิป')
    try {
      // Phone photos are several MB; a 1200px JPEG keeps the slip readable and small.
      setSlip({ url: await shrinkPhoto(file), name: file.name })
    } catch {
      // The browser could not redraw it: send the file as it is when it is already small.
      if (/^image\/(jpeg|png|webp)$/.test(file.type) && file.size <= 1.4 * 1024 * 1024) {
        const url = await new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = fail; r.readAsDataURL(file) })
        setSlip({ url, name: file.name })
      } else {
        toast.error('เปิดรูปนี้ไม่ได้ ลองแคปหน้าจอสลิปแล้วเลือกใหม่')
      }
    }
  }

  async function submit() {
    if (sending) return
    if (demo) return setStep(4)
    setSending(true)
    try {
      // TODO: verify the slip with a slip-check service instead of trusting the typed amount.
      await api.sendGift(event.slug, { name: name.trim(), message: message.trim(), amount: amt, slip: slip.url })
      setStep(4)
    } catch (e) {
      toast.error(errorText(e))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream text-[17px]">
      <div className="mx-auto max-w-[480px]">
        {demo && <p className="bg-gold px-4 py-2 text-center text-[15px] font-semibold text-maroon-deep">หน้าทดลอง ไม่มีการโอนเงินและไม่เก็บข้อมูล</p>}
        <FlapHeader theme={theme} height={200}>
          <div className="px-6 pt-[22px] text-center text-surface">
            <div className="text-sm tracking-wide opacity-90">{t.ribbon} · {thaiDate(event.date)}</div>
            <h1 className="mt-1 font-display text-[clamp(30px,9vw,40px)] font-semibold leading-tight">{event.hosts || event.title}</h1>
            {event.venue && <div className="text-sm opacity-90">{event.venue}</div>}
          </div>
        </FlapHeader>

        {step < 4 && (
          <ol aria-label="ขั้นตอน" className="mx-6 mt-8 grid grid-cols-3 gap-1.5">
            {['ชื่อ', 'โอน', 'สลิป'].map((l, i) => {
              const done = i + 1 < step
              const cur = i + 1 === step
              return (
                <li key={l} className="flex flex-col gap-1.5" aria-current={cur ? 'step' : undefined}>
                  <div className={`h-1.5 rounded-full ${done ? 'bg-sage' : cur ? 'bg-maroon' : 'bg-line'}`} />
                  <div className={`text-sm ${cur ? 'font-bold' : 'font-medium text-muted'}`}>{i + 1}. {l}</div>
                </li>
              )
            })}
          </ol>
        )}

        {step === 1 && (
          <section className="cn-pane flex flex-col gap-[18px] px-6 pb-2 pt-5">
            <div>
              <label className="label" htmlFor="g-name">ชื่อของคุณ</label>
              <input id="g-name" className="input border-ink text-[19px]" placeholder="เช่น ป้าแดง (ข้างบ้าน)" value={name} onChange={(e) => setName(e.target.value)} />
              <p className="hint mt-1.5">เจ้าภาพจะเห็นชื่อนี้ในสมุดซอง</p>
            </div>
            <div>
              <label className="label" htmlFor="g-msg">{t.blessingHint} <span className="font-normal text-muted">(ไม่บังคับ)</span></label>
              <textarea id="g-msg" rows={3} className="input resize-none py-3 font-display font-semibold" value={message} onChange={(e) => setMessage(e.target.value)} />
              <div className="mt-2 flex flex-wrap gap-2">
                {t.wishes.map((w) => (
                  <button key={w} type="button" onClick={() => setMessage(w)}
                    className="min-h-[40px] rounded-full border-[1.5px] border-line bg-surface px-3.5 text-[15px] hover:bg-sand">{w}</button>
                ))}
              </div>
            </div>
            <button className="btn-primary min-h-[60px] text-xl" disabled={!name.trim()} onClick={() => setStep(2)}>ถัดไป ใส่ซอง</button>
            <p className="text-center text-[13px] text-muted">
              ชื่อ คำอวยพร และสลิปของคุณ เจ้าภาพเห็นได้คนเดียว อ่าน<Link to="/privacy" className="underline underline-offset-2">นโยบายความเป็นส่วนตัว</Link>
            </p>
          </section>
        )}

        {step === 2 && (
          <section className="cn-pane flex flex-col gap-3.5 px-6 pb-2 pt-5">
            <div className="font-semibold">ใส่ซองเท่าไร</div>
            <div className="grid grid-cols-3 gap-2">
              {AMOUNTS.map((a) => (
                <button key={a} type="button" onClick={() => setAmount(String(a))} aria-pressed={amt === a}
                  className={`min-h-[52px] rounded-[10px] border-2 text-lg font-semibold ${amt === a ? 'border-maroon bg-maroon text-surface' : 'border-line bg-surface'}`}>
                  {a.toLocaleString('en-US')}
                </button>
              ))}
            </div>
            <div>
              <label className="sr-only" htmlFor="g-amt">หรือใส่จำนวนเอง (บาท)</label>
              <input id="g-amt" inputMode="numeric" className="input text-center text-xl font-semibold" placeholder="หรือใส่จำนวนเอง"
                value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ''))} />
            </div>
            {amt > 0 && payload && (
              <div className="rounded-[12px] border-2 border-ink bg-surface px-4 pb-4 pt-[18px] text-center shadow-[0_10px_24px_rgba(42,32,36,.08)]">
                <div className="hint">สแกนจ่ายด้วยพร้อมเพย์</div>
                <div className="mx-auto mt-2 inline-block rounded-[10px] border border-line bg-white p-2">
                  <QRCodeSVG value={payload} size={176} level="M" fgColor="#2A2024" />
                </div>
                <div className="mt-2.5 font-display font-semibold text-[32px] text-maroon">{baht(amt)}</div>
                <div className="-mx-4 mt-2.5 border-t-2 border-dashed border-line" />
                <div className="mt-2.5 text-[15px] text-muted">เข้าบัญชี <strong className="text-ink">{event.accountName}</strong><br />พร้อมเพย์ {maskPromptpay(event.promptpay)}</div>
              </div>
            )}
            {demo && amt > 0 && (
              <div className="rounded-[12px] border-2 border-dashed border-line bg-surface px-5 py-7 text-center">
                <div className="font-display text-[32px] font-semibold text-maroon">{baht(amt)}</div>
                <p className="mt-2 text-muted">งานจริงจะมี QR พร้อมเพย์ของเจ้าภาพตรงนี้ พร้อมยอดที่แขกเลือก</p>
              </div>
            )}
            <p className="text-center font-display font-semibold text-base text-maroon">{demo ? 'หน้าทดลอง ไม่ต้องโอนจริง' : <>แคปหน้าจอ แล้วสแกนจากแอปธนาคารได้เลย</>}</p>
            <div className="flex gap-2.5">
              <BackBtn onClick={() => setStep(1)} />
              <button className="btn-primary min-h-[60px] flex-1 text-xl" disabled={amt <= 0} onClick={() => setStep(3)}>{demo ? 'ถัดไป' : 'โอนแล้ว ถัดไป'}</button>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="cn-pane flex flex-col gap-4 px-6 pb-2 pt-5">
            <div>
              <div className="font-semibold">แนบสลิปให้เจ้าภาพ</div>
              <div className="hint">เจ้าภาพเปิดดูได้จากสมุดซอง ไม่ต้องส่งในไลน์ซ้ำ</div>
            </div>
            {demo ? (
              <p className="rounded-[12px] border-2 border-dashed border-line bg-surface px-5 py-10 text-center text-muted">งานจริง แขกเลือกรูปสลิปจากมือถือตรงนี้<br />หน้าทดลองข้ามขั้นนี้ได้เลย</p>
            ) : !slip ? (
              <label className="flex h-[280px] cursor-pointer flex-col items-center justify-center gap-3 rounded-[12px] border-[2.5px] border-dashed border-[#D9C9CC] bg-surface">
                <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#F4EFF0" /><path d="M32 42V22M23 30l9-9 9 9" fill="none" stroke="#6A1423" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                <span className="text-[19px] font-semibold">แตะเพื่อเลือกรูปสลิป</span>
                <span className="hint">จากอัลบั้มรูปในมือถือ</span>
                <input type="file" accept="image/*" className="sr-only" onChange={onSlip} />
              </label>
            ) : (
              <div className="cn-pop flex items-center gap-3.5 rounded-[12px] border-2 border-sage bg-surface p-3.5">
                <img src={slip.url} alt="สลิปที่แนบ" className="h-24 w-[72px] flex-none rounded-lg border border-line object-cover" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 font-bold text-sage-dark"><Check />แนบสลิปแล้ว</div>
                  <div className="mt-1 truncate text-[15px]">ยอด {baht(amt)} · {slip.name}</div>
                  <label className="mt-1.5 inline-block cursor-pointer text-sm text-maroon underline underline-offset-4">
                    เปลี่ยนรูป<input type="file" accept="image/*" className="sr-only" onChange={onSlip} />
                  </label>
                </div>
              </div>
            )}
            <div className="flex gap-2.5">
              <BackBtn onClick={() => setStep(2)} />
              <button className="btn-primary min-h-[60px] flex-1 text-xl disabled:bg-[#D9CFD1] disabled:opacity-100 disabled:shadow-none" disabled={(!slip && !demo) || sending} onClick={submit}>{sending ? 'กำลังส่ง…' : 'ส่งซอง'}</button>
            </div>
          </section>
        )}

        {step === 4 && (
          <section className="cn-pane flex flex-col items-center gap-3.5 px-6 pb-2 pt-[30px] text-center">
            <div className="cn-pop relative h-[130px] w-[200px]" aria-hidden="true">
              <svg viewBox="0 0 200 130" width="200" height="130">
                <rect x="2" y="2" width="196" height="126" rx="8" fill={theme.flap} stroke="#2A2024" strokeWidth="2.5" />
                <path d="M2 2 L92 70 Q100 76 108 70 L198 2" fill={theme.flap} stroke="#2A2024" strokeWidth="2.5" strokeLinejoin="round" style={{ filter: 'brightness(1.08)' }} />
                <path d="M2 128 L80 66 M198 128 L120 66" stroke="#2A2024" strokeOpacity=".25" strokeWidth="2" />
              </svg>
              <div className="absolute left-[74px] top-[46px]"><Seal size={52} /></div>
            </div>
            <h2 className="font-display text-[26px] font-semibold leading-snug">ใส่ซองเรียบร้อย<br />{t.thanks}</h2>
            <div>{name} · <strong>{baht(amt)}</strong></div>
            {message && (
              <div className="w-full -rotate-1 rounded-[10px] border-[1.5px] border-line bg-surface px-4 py-3.5 font-display font-semibold text-maroon">“{message}”</div>
            )}
            {demo ? <DemoBook name={name} message={message} amount={amt} /> : (
              <>
                <p className="hint text-[15px]">เจ้าภาพได้รับชื่อ{message ? 'และข้อความ' : ''}ของคุณแล้ว</p>
                {/* Never advertise to mourners. */}
                {event.type !== 'funeral' && (
                  <p className="mt-2 text-[15px]">กำลังจะมีงานเหมือนกัน? <Link to="/" className="font-semibold text-maroon underline underline-offset-4">ทำหน้ารับซองของคุณ ฟรี</Link></p>
                )}
              </>
            )}
          </section>
        )}

        <footer className="px-6 pb-6 pt-4 text-center text-[13px] text-muted">
          ให้บริการโดย <span className="font-display font-semibold text-[15px] text-ink">ช่วยงาน</span> · ไม่หักจากยอดซอง
          <LegalLinks className="mt-1.5 gap-3" />
        </footer>
      </div>
    </div>
  )
}
