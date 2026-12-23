import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import { PLANS, PAID_PLANS } from '../lib/eventTypes.js'
import { baht } from '../lib/format.js'

// One comparison table; every number is read from the rules the server enforces.
// The guest count marks the plan that fits.
const GUEST_OPTIONS = [100, 300, 500, 1000]
const recommend = (guests) => PAID_PLANS.find((p) => p.quota >= guests) || PAID_PLANS[PAID_PLANS.length - 1]

const ROWS = [
  ['เห็นชื่อแขกที่โอน', (p) => (p.quota === Infinity ? 'ไม่จำกัด' : `${p.quota.toLocaleString('en-US')} คน`)],
  ['รูปบนป้าย', (p) => (p.photos ? `${p.photos} รูป` : 'ไม่มี')],
]

export default function Pricing() {
  const [guests, setGuests] = useState(300)
  const best = recommend(guests)
  const shown = guests === 1000 ? '1,000+' : guests.toLocaleString('en-US')
  const soon = PAID_PLANS.map((p) => [p.name, p.features.filter((f) => f.soon).map((f) => f.t)]).filter(([, l]) => l.length)
  const tint = (p) => (p.id === best.id ? 'sm:bg-maroon-tint' : '')

  return (
    <section id="pricing" className="scroll-mt-20 bg-white">
      <div className="mx-auto max-w-[1120px] px-[max(5vw,16px)] py-20 sm:py-28">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <div>
            <h2 className="font-display text-[clamp(28px,3.4vw,42px)] font-semibold leading-snug [text-wrap:balance]">ค่าบริการครั้งเดียวต่องาน</h2>
            <p className="mt-2 text-lg text-muted">ไม่หักจากยอดซอง ไม่มีค่ารายเดือน</p>
          </div>
          <fieldset>
            <legend className="mb-2 text-[15px] text-muted">จำนวนแขกโดยประมาณ</legend>
            <div className="flex overflow-hidden rounded-lg border border-line">
              {GUEST_OPTIONS.map((g) => (
                <label key={g} className={`flex min-h-[46px] cursor-pointer items-center border-l border-line px-4 first:border-l-0 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-inset has-[:focus-visible]:ring-gold sm:px-5 ${guests === g ? 'bg-maroon font-semibold text-white' : 'hover:bg-maroon-tint'}`}>
                  <input type="radio" name="guests" value={g} checked={guests === g} onChange={() => setGuests(g)} className="sr-only" />
                  {g === 1000 ? '1,000+' : g}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <table className="mt-10 w-full table-fixed border-collapse text-center">
          <caption className="sr-only">เทียบราคาและสิ่งที่ได้ในแต่ละแพ็ก</caption>
          <thead>
            <tr className="border-b border-line">
              <td className="hidden w-[26%] sm:table-cell" />
              {PLANS.map((p) => (
                <th key={p.id} scope="col" className={`rounded-t-xl px-1 pb-6 pt-5 align-top font-semibold ${tint(p)}`}>
                  <span className="block text-[15px] sm:text-lg">{p.name}</span>
                  <span className="mt-1 block text-[22px] font-semibold leading-tight tabular-nums text-maroon sm:text-[38px]">{baht(p.price)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, value]) => (
              <Fragment key={label}>
                {/* Phones: the label sits above its row instead of taking a column. */}
                <tr className="sm:hidden"><th scope="rowgroup" colSpan={PLANS.length} className="pt-4 text-left text-sm font-normal text-muted">{label}</th></tr>
                <tr className="border-b border-line">
                  <th scope="row" className="hidden py-5 pr-4 text-left font-normal text-muted sm:table-cell sm:text-lg">{label}</th>
                  {PLANS.map((p) => <td key={p.id} className={`px-1 pb-4 pt-2 text-[15px] font-medium sm:py-5 sm:text-lg ${tint(p)}`}>{value(p)}</td>)}
                </tr>
              </Fragment>
            ))}
            <tr>
              <td className="hidden sm:table-cell" />
              {PLANS.map((p) => (
                <td key={p.id} className={`rounded-b-xl px-1 py-6 sm:px-4 ${tint(p)}`}>
                  <Link to={`/host/new?plan=${p.id}`} aria-label={`เลือกแพ็ก${p.name}`}
                    className={`inline-flex min-h-[48px] w-full items-center justify-center rounded-lg border font-semibold no-underline ${p.id === best.id ? 'border-maroon bg-maroon text-white hover:bg-maroon-dark' : 'border-maroon/40 text-maroon hover:bg-maroon-tint'}`}>เลือก</Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        <div className="mt-8 grid gap-x-14 gap-y-4 border-t border-line pt-8 leading-relaxed md:grid-cols-2">
          <p aria-live="polite"><strong>เหมาะกับงานแขก {shown} คน</strong> คือแพ็ก{best.name} ถ้าแขกมามากกว่าที่คาด อัปเกรดทีหลังได้โดยจ่ายแค่ส่วนต่าง</p>
          <p>ทุกแพ็กได้หน้ารับซอง ป้าย QR 5 ขนาด 6 ธีม จดซองกระดาษ และส่งออก Excel ส่วนงานศพใส่รูปบนป้ายได้ 1 รูปในแพ็กที่มีค่าบริการ</p>
          <p className="text-[15px] text-muted md:col-span-2">
            อยู่ระหว่างพัฒนา ยังใช้ไม่ได้: {soon.map(([name, l]) => `${l.join(' และ ')} (แพ็ก${name})`).join(', ')}
          </p>
        </div>
      </div>
    </section>
  )
}
