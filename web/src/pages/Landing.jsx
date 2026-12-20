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
        <div className="mx-auto flex min-h-[64px] max-w-[1440px] items-center justify-between gap-4 px-[max(5vw,16px)] py-3 sm:min-h-[88px]">
          <Logo />
          <nav className="flex items-center gap-x-7 font-semibold">
            <a href="#how" className="hidden no-underline md:inline">วิธีใช้</a>
            <a href="#pricing" className="hidden no-underline md:inline">ราคา</a>
            <Link to="/host" className="hidden no-underline sm:inline">เข้าสู่ระบบ</Link>
            <Link to="/host/new" className="inline-flex min-h-[44px] items-center border-2 border-ink px-4 no-underline hover:bg-sand sm:min-h-[46px] sm:px-5">สร้างงาน</Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto grid max-w-[1440px] grid-cols-[minmax(0,1fr)] items-center gap-12 px-[max(5vw,16px)] py-12 lg:grid-cols-12 lg:gap-6 lg:py-16">
        <div className="flex flex-col gap-7 lg:col-span-6">
          <h1 className="font-display text-[clamp(44px,7vw,92px)] font-normal leading-[1.12] tracking-[-1px]">
            ใส่ซองได้<br /><span className="whitespace-nowrap"><span className="text-clay">ไม่</span>ต้องมีซอง</span>
          </h1>
          <p className="text-xl leading-relaxed sm:whitespace-nowrap lg:text-[clamp(15px,1.4vw,20px)]">แขกสแกน ใส่ชื่อ โอนเข้าบัญชีเจ้าภาพ ทุกซองถูกจดลงสมุดให้เอง</p>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/host/new" className="inline-flex min-h-[60px] items-center bg-clay px-8 text-[19px] font-bold text-surface no-underline hover:bg-clay-dark">
              สร้างหน้ารับซอง {baht(299)}
            </Link>
            <Link to="/e/demo-wedding" className="text-lg font-semibold underline underline-offset-[6px]">ดูหน้าที่แขกเห็น</Link>
          </div>
          <div className="flex flex-col gap-3 border-t border-line pt-6">
          <div className="flex items-center gap-4 sm:gap-5">
            {/* Rubber stamp: thumps down once on load. */}
            <div className="cn-stamp flex-none">
              <svg aria-hidden="true" viewBox="0 0 160 160" className="h-[92px] w-[92px] -rotate-[12deg] sm:h-[116px] sm:w-[116px]">
                <defs>
                  <path id="cn-stamp-arc" d="M80 80 m-50 0 a50 50 0 1 1 100 0" />
                </defs>
                <g>
                  <circle cx="80" cy="80" r="74" fill="#F6E1DA" stroke="#C8684F" strokeWidth="6" />
                  <circle cx="80" cy="80" r="63" fill="none" stroke="#C8684F" strokeWidth="1.8" strokeDasharray="2 4" />
                  <text fontFamily="Anuphan, sans-serif" fontSize="18" fontWeight="700" letterSpacing="1" fill="#8E4A3A">
                    <textPath href="#cn-stamp-arc" startOffset="50%" textAnchor="middle">ไม่หักจากยอดซอง</textPath>
                  </text>
                  <text x="80" y="102" textAnchor="middle" fontFamily="Chonburi, serif" fontSize="54" fill="#C8684F">0%</text>
                  <path d="M38 118 H62 M98 118 H122" stroke="#C8684F" strokeWidth="2.5" strokeLinecap="round" />
                  <circle cx="80" cy="118" r="3" fill="#C8684F" />
                </g>
              </svg>
            </div>
            <div>
              <div className="whitespace-nowrap font-display text-[clamp(21px,2.4vw,30px)] leading-tight text-clay-dark">ไม่หักจากยอดซอง</div>
              <div className="mt-1 text-[15px] sm:text-[17px]">แขกใส่ <strong>{baht(1000)}</strong> เจ้าภาพได้ <strong>{baht(1000)}</strong> เต็ม</div>
            </div>
          </div>
          <p className="text-muted sm:whitespace-nowrap lg:text-[clamp(13px,1.1vw,16px)]">เงินเข้าพร้อมเพย์ของเจ้าภาพโดยตรง จ่ายค่าบริการครั้งเดียวต่องาน</p>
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
