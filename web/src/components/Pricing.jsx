import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PAID_PLANS as PLANS, PLANS as ALL_PLANS } from '../lib/eventTypes.js'
import { baht } from '../lib/format.js'

// Pricing with honest nudges only: fit the plan to the guest count, show the
// price per guest, compare with a percentage fee, and remove the fear of picking
// too small (upgrade later for the difference, guests are never blocked).
const GUEST_OPTIONS = [100, 300, 500, 1000]
const AVG_GIFT = 500 // example only, labelled as such on the page
const PERCENT_FEE = 0.02 // example only, labelled as such on the page

const recommend = (guests) => PLANS.find((p) => p.quota >= guests) || PLANS[PLANS.length - 1]
const perGuest = (p, guests) => p.price / Math.min(guests, p.quota)
const FREE = ALL_PLANS.find((p) => p.price === 0)
const satang = (n) => `฿${n.toFixed(2).replace(/\.00$/, '')}`

function Check({ tone = 'sage' }) {
  const [bg, fg] = tone === 'clay' ? ['#F6E1DA', '#A9543F'] : ['#E4EEE7', '#4E7A5E']
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" className="mt-0.5 flex-none">
      <circle cx="10" cy="10" r="9" fill={bg} />
      <path d="M5.5 10.5l3 3 6-6.5" fill="none" stroke={fg} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function Pricing() {
  const [guests, setGuests] = useState(300)
  const best = recommend(guests)
  const giftTotal = guests * AVG_GIFT
  const feeLost = giftTotal * PERCENT_FEE

  return (
    <section id="pricing" className="bg-sand">
      <div className="mx-auto max-w-[1280px] px-[max(5vw,16px)] py-16 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 className="font-display text-[clamp(30px,4vw,40px)] font-normal leading-tight">ราคาต่องาน จ่ายครั้งเดียว</h2>
            <p className="mt-2 text-muted">ไม่มีค่าธรรมเนียมจากยอดซอง เงินเข้าบัญชีเจ้าภาพเต็มจำนวน</p>
          </div>
          <fieldset>
            <legend className="mb-2 text-[15px] font-semibold">งานของคุณมีแขกประมาณกี่คน</legend>
            <div className="flex rounded-[14px] bg-surface p-1 shadow-[0_1px_3px_rgba(58,51,44,.12)]">
              {GUEST_OPTIONS.map((g) => (
                <label key={g} className={`flex min-h-[44px] cursor-pointer items-center rounded-[10px] px-3.5 text-[15px] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-clay sm:px-4 ${guests === g ? 'bg-ink font-bold text-surface' : 'font-medium hover:bg-sand'}`}>
                  <input type="radio" name="guests" value={g} checked={guests === g} onChange={() => setGuests(g)} className="sr-only" />
                  {g === 1000 ? '1,000+' : g.toLocaleString('en-US')}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {PLANS.map((p) => {
            const on = p.id === best.id
            const fits = p.quota >= guests
            return (
              <div key={p.id} className={`relative flex flex-col rounded-[20px] bg-surface p-7 transition ${on ? 'order-first border-2 border-clay shadow-[0_16px_36px_rgba(200,104,79,.16)] md:order-none md:-translate-y-2' : 'border-[1.5px] border-line'}`}>
                {on ? (
                  <span className="absolute -top-3.5 left-7 rounded-full bg-clay px-3 py-0.5 text-sm font-semibold text-surface">
                    เหมาะกับงานแขก {guests === 1000 ? '1,000+' : guests.toLocaleString('en-US')} คน
                  </span>
                ) : p.popular && (
                  <span className="absolute -top-3.5 left-7 rounded-full border-[1.5px] border-clay bg-surface px-3 py-0.5 text-sm font-semibold text-clay-dark">ยอดนิยม</span>
                )}
                <h3 className="text-lg font-bold">{p.name}</h3>
                <p className="mt-2 font-display text-[40px] leading-tight">{baht(p.price)}</p>
                <p className="text-sm text-muted">{p.guests}</p>
                <p className={`mt-3 rounded-[10px] px-3 py-2 text-[15px] ${fits ? 'bg-sage-soft text-sage-dark' : 'bg-[#F5EBD3] text-[#8A6A2E]'}`}>
                  {fits
                    ? <>ตกแขกละ <strong>{satang(perGuest(p, guests))}</strong> ที่แขก {guests.toLocaleString('en-US')} คน</>
                    : <>แขกเกินแพ็กยังใส่ซองได้ แต่ต้องอัปเกรดเพื่อดูชื่อครบ</>}
                </p>
                <ul className="mt-5 flex-1 space-y-2.5">
                  {p.features.map((f) => (
                    <li key={f.t} className={`flex items-start gap-2.5 ${f.soon ? 'text-muted' : ''}`}>
                      {f.soon ? <span aria-hidden="true" className="mt-0.5 h-5 w-5 flex-none rounded-full border-2 border-dashed border-line" /> : <Check />}
                      <span>
                        {f.t}
                        {f.soon && <span className="ml-2 whitespace-nowrap rounded-full bg-sand px-2 py-0.5 text-xs font-semibold text-clay-deep">เร็ว ๆ นี้</span>}
                      </span>
                    </li>
                  ))}
                </ul>
                <Link to={`/host/new?plan=${p.id}`} className={`${on ? 'btn-primary' : 'btn-ghost'} mt-7 w-full no-underline`}>เลือกแพ็กนี้</Link>
              </div>
            )
          })}
        </div>

        {FREE && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[20px] border-[1.5px] border-dashed border-[#D9BFA0] bg-cream px-6 py-5 sm:px-7">
            <p className="text-[17px]">
              <strong>อยากลองก่อน? เริ่มฟรี</strong>{' '}
              <span className="text-muted">เปิดรับซองได้ทันที เห็นชื่อแขก {FREE.quota} คนแรก ยอดรวมเห็นครบทุกซอง อัปเกรดเมื่อไหร่ก็ได้</span>
            </p>
            <Link to={`/host/new?plan=${FREE.id}`} className="btn-ghost no-underline">สร้างงานฟรี</Link>
          </div>
        )}

        <div className="mt-10 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
          <div className="rounded-[20px] border-[1.5px] border-line bg-surface p-6 sm:p-7">
            <h3 className="font-display text-2xl font-normal">เทียบกับระบบที่หักเป็นเปอร์เซ็นต์</h3>
            <p className="mt-1 text-sm text-muted">
              ตัวอย่างคำนวณ: แขก {guests === 1000 ? '1,000' : guests.toLocaleString('en-US')} คน ใส่ซองเฉลี่ย {baht(AVG_GIFT)} รวม {baht(giftTotal)}
            </p>
            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-[14px] bg-cream p-4">
                <dt className="text-[15px] text-muted">ระบบที่หัก {PERCENT_FEE * 100}% จากยอดซอง</dt>
                <dd className="mt-1 font-display text-[32px] leading-tight text-muted line-through decoration-clay/60 decoration-2">{baht(feeLost)}</dd>
              </div>
              <div className="rounded-[14px] bg-[#F6E1DA] p-4">
                <dt className="text-[15px] text-clay-deep">ช่วยงาน แพ็ก{best.name} จ่ายครั้งเดียว</dt>
                <dd className="mt-1 font-display text-[32px] leading-tight text-clay-dark">{baht(best.price)}</dd>
              </div>
            </dl>
            {feeLost > best.price && (
              <p className="mt-4 text-[17px]">
                เจ้าภาพเก็บเงินไว้ได้อีก <strong className="text-clay-dark">{baht(feeLost - best.price)}</strong> เทียบกับระบบที่หักเปอร์เซ็นต์
              </p>
            )}
          </div>

          <ul className="flex flex-col justify-center gap-4 rounded-[20px] bg-[#EDE3D4] p-6 sm:p-7">
            <li className="flex items-start gap-3"><Check tone="clay" /><span><strong>เลือกเล็กไว้ก่อนได้</strong><br /><span className="text-muted">แขกมาเยอะกว่าคาด อัปเกรดทีหลังจ่ายแค่ส่วนต่าง</span></span></li>
            <li className="flex items-start gap-3"><Check tone="clay" /><span><strong>งานไม่สะดุดกลางคัน</strong><br /><span className="text-muted">แขกเกินแพ็กก็ยังสแกนใส่ซองได้ตามปกติ</span></span></li>
            <li className="flex items-start gap-3"><Check tone="clay" /><span><strong>ไม่หักจากยอดซองแม้แต่บาทเดียว</strong><br /><span className="text-muted">เงินเข้าพร้อมเพย์เจ้าภาพตรง ช่วยงานไม่ได้ถือเงิน</span></span></li>
          </ul>
        </div>
      </div>
    </section>
  )
}
