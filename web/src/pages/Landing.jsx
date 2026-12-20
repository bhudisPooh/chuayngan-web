import { Link } from 'react-router-dom'
import Logo from '../components/Logo.jsx'
import HeroEnvelope from '../components/HeroEnvelope.jsx'
import { PLANS } from '../lib/eventTypes.js'
import { baht } from '../lib/format.js'

const STEPS = [
  { title: 'สร้างงาน รับป้าย QR', body: 'กรอกชื่องาน วันที่ และพร้อมเพย์ของเจ้าภาพ ได้ป้ายตั้งโต๊ะพร้อมพิมพ์ เลือกธีมได้' },
  { title: 'แขกสแกน ใส่ชื่อ โอน', body: 'ไม่ต้องลงแอป แขกใส่ชื่อ เลือกคำอวยพร แล้วโอนเข้าบัญชีเจ้าภาพโดยตรง' },
  { title: 'สมุดซองจดให้เอง', body: 'ใครให้เท่าไร ยอดรวมเท่าไร เห็นทันที ซองกระดาษก็จดรวมไว้ที่เดียวกันได้' },
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-cream">
      <header className="border-b-2 border-ink">
        <div className="mx-auto flex min-h-[88px] max-w-[1440px] flex-wrap items-center justify-between gap-4 px-[max(5vw,16px)] py-3">
          <Logo />
          <nav className="flex flex-wrap items-center gap-x-7 gap-y-2 font-semibold">
            <a href="#how" className="no-underline">วิธีใช้</a>
            <a href="#pricing" className="no-underline">ราคา</a>
            <Link to="/host" className="no-underline">เข้าสู่ระบบ</Link>
            <Link to="/host/new" className="inline-flex min-h-[46px] items-center border-2 border-ink px-5 no-underline hover:bg-sand">สร้างงาน</Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto grid max-w-[1440px] items-center gap-12 px-[max(5vw,16px)] py-12 lg:grid-cols-12 lg:gap-6 lg:py-16">
        <div className="flex flex-col gap-7 lg:col-span-6">
          <h1 className="font-display text-[clamp(52px,7vw,92px)] font-normal leading-[1.12] tracking-[-1px]">
            ใส่ซองได้<br /><span className="whitespace-nowrap"><span className="text-clay">ไม่</span>ต้องมีซอง</span>
          </h1>
          <p className="text-xl leading-relaxed sm:whitespace-nowrap lg:text-[clamp(15px,1.4vw,20px)]">แขกสแกน ใส่ชื่อ โอนเข้าบัญชีเจ้าภาพ ทุกซองถูกจดลงสมุดให้เอง</p>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/host/new" className="inline-flex min-h-[60px] items-center bg-clay px-8 text-[19px] font-bold text-surface no-underline hover:bg-clay-dark">
              สร้างหน้ารับซอง {baht(299)}
            </Link>
            <Link to="/e/demo-wedding" className="text-lg font-semibold underline underline-offset-[6px]">ดูหน้าที่แขกเห็น</Link>
          </div>
          <div className="flex items-center gap-4 border-t border-line pt-6">
            <svg aria-hidden="true" width="72" height="72" viewBox="0 0 140 140" className="flex-none -rotate-[14deg]">
              <circle cx="70" cy="70" r="64" fill="none" stroke="#C8684F" strokeWidth="5" />
              <circle cx="70" cy="70" r="54" fill="none" stroke="#C8684F" strokeWidth="2" />
              <text x="70" y="84" textAnchor="middle" fontFamily="Chonburi, serif" fontSize="40" fill="#C8684F">0%</text>
            </svg>
            <p className="leading-normal"><strong>ไม่หักจากยอดซอง</strong><br /><span className="text-muted sm:whitespace-nowrap lg:text-[clamp(13px,1.05vw,16px)]">เงินเข้าพร้อมเพย์ของเจ้าภาพโดยตรง จ่ายค่าบริการครั้งเดียวต่องาน</span></p>
          </div>
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          <HeroEnvelope />
        </div>
      </section>

      <div className="border-y-2 border-ink">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-[max(5vw,16px)] py-5 text-[15px]">
          <div className="flex items-center gap-2.5"><span className="cn-dot h-2.5 w-2.5 rounded-full bg-clay" />ล่าสุด: ลุงชัย ใส่ซอง ฿500 ในงานบวชน้องโอ๊ต <span className="text-muted">(ตัวอย่าง)</span></div>
          <div className="flex flex-wrap gap-x-7 gap-y-1 text-muted"><span>งานแต่ง</span><span>งานบวช</span><span>งานศพ</span><span>ขึ้นบ้านใหม่</span></div>
        </div>
      </div>

      <section id="how" className="mx-auto max-w-[1280px] px-[max(5vw,16px)] py-20">
        <h2 className="font-display text-[40px] font-normal">ใช้ง่าย 3 ขั้น</h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="card p-7">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sand font-display text-xl text-clay-deep">{i + 1}</span>
              <h3 className="mt-5 text-xl font-bold">{s.title}</h3>
              <p className="mt-2 text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="pricing" className="bg-sand">
        <div className="mx-auto max-w-[1280px] px-[max(5vw,16px)] py-20">
          <h2 className="font-display text-[40px] font-normal">ราคาต่องาน จ่ายครั้งเดียว</h2>
          <p className="mt-2 text-muted">ไม่มีค่าธรรมเนียมจากยอดซอง เงินเข้าบัญชีเจ้าภาพเต็มจำนวน</p>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {PLANS.map((p) => (
              <div key={p.id} className={`relative flex flex-col rounded-[20px] bg-surface p-7 ${p.popular ? 'border-2 border-clay' : 'border-[1.5px] border-line'}`}>
                {p.popular && <span className="absolute -top-3.5 left-7 rounded-full bg-clay px-3 py-0.5 text-sm font-semibold text-surface">ยอดนิยม</span>}
                <h3 className="text-lg font-bold">{p.name}</h3>
                <p className="mt-2 font-display text-[40px] leading-tight">{baht(p.price)}</p>
                <p className="text-sm text-muted">{p.guests}</p>
                <ul className="mt-5 flex-1 space-y-2.5">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" className="mt-0.5 flex-none"><circle cx="10" cy="10" r="9" fill="#E4EEE7" /><path d="M5.5 10.5l3 3 6-6.5" fill="none" stroke="#4E7A5E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link to={`/host/new?plan=${p.id}`} className={`${p.popular ? 'btn-primary' : 'btn-ghost'} mt-7 w-full no-underline`}>เลือกแพ็กนี้</Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t-2 border-ink py-8 text-center text-sm text-muted">
        © {new Date().getFullYear()} ช่วยงาน · เงินทุกบาทโอนตรงเข้าบัญชีเจ้าภาพ
      </footer>
    </div>
  )
}
