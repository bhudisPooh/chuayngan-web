import { Link } from 'react-router-dom'
import Logo, { Wordmark } from '../components/Logo.jsx'
import Pricing from '../components/Pricing.jsx'
import { GoldLattice, InviteFrame, Flower } from '../components/ThaiOrnament.jsx'
import { BOOK_KEEP_YEARS, SLIP_KEEP_DAYS } from '../lib/eventTypes.js'
import { CONTACT } from './Legal.jsx'
// Pictures of the real app with example data; the QR codes lead to /e/demo.
import dashboard from '../assets/landing/dashboard.webp'
import guest from '../assets/landing/guest.webp'
import signWedding from '../assets/landing/sign-wedding.webp'
import signOrdination from '../assets/landing/sign-ordination.webp'
import signFuneral from '../assets/landing/sign-funeral.webp'

const FACTS = [
  ['เงินเข้าบัญชีเจ้าภาพโดยตรง', 'แขกโอนเข้าพร้อมเพย์ของเจ้าภาพ ช่วยงานไม่ถือเงินและไม่หักจากยอดซอง'],
  ['แขกไม่ต้องลงแอป', 'สแกนป้าย ใส่ชื่อ เขียนอวยพร แล้วโอนผ่านแอปธนาคารที่ใช้อยู่'],
  ['ทุกซองอยู่ในสมุดเล่มเดียว', 'ซองโอนบันทึกให้เอง ซองกระดาษจดเพิ่มได้ ส่งออก Excel ไว้ใส่คืนงานเขา'],
]
const SIGNS = [
  [signOrdination, 'งานบวช'],
  [signWedding, 'งานแต่ง'],
  [signFuneral, 'งานศพ'],
]
const FAQ = [
  ['เงินของแขกผ่านช่วยงานไหม', 'ไม่ผ่าน แขกโอนเข้าพร้อมเพย์ของเจ้าภาพโดยตรง เราบันทึกเฉพาะชื่อ คำอวยพร ยอด และสลิปที่แขกแนบ'],
  ['แขกมาเกินแพ็กจะเกิดอะไรขึ้น', 'แขกยังใส่ซองได้ตามปกติและยอดรวมยังครบ ส่วนชื่อที่เกินและการส่งออก Excel จะเปิดเมื่ออัปเกรด โดยจ่ายแค่ส่วนต่าง'],
  ['เก็บข้อมูลแขกไว้นานแค่ไหน', `รูปสลิปเก็บ ${SLIP_KEEP_DAYS} วัน สมุดซองเก็บ ${BOOK_KEEP_YEARS} ปีหลังวันงาน แล้วลบอัตโนมัติ เจ้าภาพลบเองก่อนได้ทุกเมื่อ`],
  ['ขอคืนค่าบริการได้ไหม', 'ขอคืนได้เต็มจำนวนถ้ายังไม่มีซองโอนเข้ามาในงานนั้น ทักแชต LINE ก่อนลบงาน'],
  ['ใครเป็นคนทำช่วยงาน', `ช่วยงานพัฒนาและดูแลโดยภู นักพัฒนาอิสระ ทักแชต LINE ${CONTACT.id} มาคุยกับคนทำได้โดยตรง`],
]

const wrap = 'mx-auto max-w-[1120px] px-[max(5vw,16px)]'
const h2 = 'font-display text-[clamp(28px,3.4vw,42px)] font-semibold leading-snug [text-wrap:balance]'

export default function Landing() {
  return (
    <div className="min-h-screen bg-white text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <div className={`${wrap} flex min-h-[68px] items-center justify-between gap-4`}>
          <Logo />
          <nav className="flex items-center gap-x-7 text-[16px] font-medium">
            <a href="#signs" className="hidden no-underline hover:text-maroon md:inline">ป้ายหน้างาน</a>
            <a href="#pricing" className="hidden no-underline hover:text-maroon md:inline">ราคา</a>
            <a href="#faq" className="hidden no-underline hover:text-maroon md:inline">คำถามที่พบบ่อย</a>
            <Link to="/login" className="inline-flex min-h-[42px] items-center rounded-lg border border-maroon/40 px-4 font-semibold text-maroon no-underline hover:bg-maroon-tint">เข้าสู่ระบบ</Link>
          </nav>
        </div>
      </header>

      <section>
        <div className="relative overflow-hidden bg-maroon text-white">
          <GoldLattice className="opacity-[.13]" />
          <InviteFrame className="inset-3 !bottom-auto h-[calc(100%-24px)] sm:inset-5 sm:h-[calc(100%-40px)]" />
          <div className={`${wrap} relative pb-[190px] pt-20 text-center sm:pb-[340px] sm:pt-24`}>
            <Flower className="mx-auto h-9 w-9 text-gold" />
            <h1 className="mt-5 font-display text-[clamp(38px,6vw,72px)] font-semibold leading-[1.35]">
              ใส่ซองได้ <span className="whitespace-nowrap">ไม่ต้องมีซอง</span>
            </h1>
            <p className="mx-auto mt-4 max-w-[32em] [text-wrap:balance] px-3 text-lg leading-relaxed text-white/90 sm:text-xl">
              แขกสแกนป้ายหน้างาน ใส่ชื่อ แล้วโอนเข้าบัญชีเจ้าภาพโดยตรง ทุกซองบันทึกลงสมุดให้เอง
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link to="/host/new?plan=free" className="inline-flex min-h-[56px] items-center rounded-lg bg-gold px-8 text-lg font-semibold text-maroon-deep no-underline hover:bg-gold-light">เริ่มสร้างงาน ฟรี</Link>
              <Link to="/e/demo" className="inline-flex min-h-[56px] items-center rounded-lg border border-white/50 px-7 text-lg font-semibold text-white no-underline hover:bg-white/10">ลองใส่ซองดูก่อน</Link>
            </div>
            <p className="mt-4 text-white/80">ลองได้ทันที ไม่ต้องล็อกอิน ไม่ต้องโอนจริง</p>
          </div>
        </div>
        <div className={`${wrap} relative -mt-[140px] sm:-mt-[290px]`}>
          <div className="relative mx-auto max-w-[940px] pr-[9%]">
            <img src={dashboard} width="2560" height="1720" alt="หน้าสมุดซองของเจ้าภาพ เห็นยอดรวม ชื่อแขก คำอวยพร และจำนวนเงิน"
              className="h-auto w-full rounded-lg border border-line shadow-[0_24px_60px_rgba(58,10,19,.22)] sm:rounded-xl" />
            <img src={guest} width="750" height="1504" alt="หน้าจอมือถือตอนแขกใส่ชื่อและคำอวยพร"
              className="absolute -bottom-8 right-0 h-auto w-[25%] rounded-[14px] border-[4px] border-ink shadow-[0_18px_44px_rgba(58,10,19,.32)] sm:-bottom-12 sm:rounded-[26px] sm:border-[7px]" />
          </div>
          <p className="mt-12 text-center text-sm text-muted sm:mt-20">ภาพจากระบบจริง ชื่อและยอดเป็นตัวอย่าง</p>
        </div>
      </section>

      <section className={`${wrap} pb-20 pt-14 sm:pb-28 sm:pt-16`}>
        <dl className="grid gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-line">
          {FACTS.map(([t, d]) => (
            <div key={t} className="md:px-9 md:first:pl-0 md:last:pr-0">
              <dt className="text-xl font-semibold text-maroon">{t}</dt>
              <dd className="mt-2 leading-relaxed text-muted">{d}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="signs" className="scroll-mt-20 border-y border-line bg-[#F8F5F5]">
        <div className={`${wrap} grid items-center gap-12 py-20 sm:py-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
          <div>
            <h2 className={h2}>ป้ายที่ตั้งหน้างานได้อย่างสมเกียรติ</h2>
            <p className="mt-4 text-lg leading-relaxed text-muted">
              กรอกชื่องาน วันที่ และพร้อมเพย์ ระบบจัดป้ายให้เข้ากับงานแต่ง งานบวช งานศพ หรือขึ้นบ้านใหม่
            </p>
            <p className="mt-4 text-lg leading-relaxed text-muted">
              พิมพ์เองได้ 5 ขนาด ตั้งแต่การ์ดวางโต๊ะแขกไปจนถึงป้าย A3 หน้าทางเข้า
            </p>
            <Link to="/host/new?plan=free" className="mt-7 inline-flex min-h-[52px] items-center rounded-lg bg-maroon px-7 text-lg font-semibold text-white no-underline hover:bg-maroon-dark">ลองทำป้าย ฟรี</Link>
          </div>
          <ul className="grid grid-cols-3 items-center gap-3 sm:gap-5">
            {SIGNS.map(([src, label], i) => (
              <li key={label} className={i === 1 ? '' : 'pt-0 sm:pt-10'}>
                <img src={src} width="1120" height="1588" loading="lazy" alt={`ป้าย QR ${label}`} className="h-auto w-full rounded border border-line shadow-[0_12px_30px_rgba(58,10,19,.14)]" />
                <p className="mt-3 text-center font-medium">{label}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Pricing />

      <section id="faq" className="scroll-mt-20 border-t border-line bg-[#F8F5F5]">
        <div className={`${wrap} grid gap-10 py-20 sm:py-28 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]`}>
          <div>
            <h2 className={h2}>คำถามที่พบบ่อย</h2>
            <p className="mt-3 text-lg text-muted">
              ถามเพิ่มได้ที่ LINE <a href={CONTACT.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-maroon underline underline-offset-4">{CONTACT.id}</a>
            </p>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map(([q, a], i) => (
              <details key={q} open={i === 0} className="group">
                <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                  {q}
                  <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5 flex-none text-maroon transition-transform group-open:rotate-180"><path d="M4 7.5l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </summary>
                <p className="pb-6 pr-9 text-[17px] leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className="relative overflow-hidden bg-maroon-dark text-white">
        <div className={`${wrap} relative flex flex-wrap items-start justify-between gap-x-16 gap-y-8 py-14`}>
          <div>
            <Wordmark />
            <p className="mt-4 text-white/75">ใส่ซองได้ ไม่ต้องมีซอง</p>
          </div>
          <nav aria-label="ท้ายหน้า" className="grid gap-x-14 gap-y-3 sm:grid-cols-2 [&_a]:text-white/85 [&_a]:no-underline hover:[&_a]:underline">
            <a href="#pricing">ราคา</a>
            <Link to="/privacy">นโยบายความเป็นส่วนตัว</Link>
            <a href={CONTACT.url} target="_blank" rel="noopener noreferrer">ทักแชต LINE {CONTACT.id}</a>
            <Link to="/terms">เงื่อนไขการใช้บริการ</Link>
          </nav>
        </div>
        <p className="relative border-t border-white/15 py-5 text-center text-sm text-white/70">© {new Date().getFullYear()} ช่วยงาน</p>
      </footer>
    </div>
  )
}
