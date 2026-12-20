import { Link } from 'react-router-dom'
import { QrCode, ListChecks, HeartHandshake, ShieldCheck, Printer, FileSpreadsheet } from 'lucide-react'
import Layout from '../components/Layout.jsx'
import { PLANS } from '../lib/eventTypes.js'
import { baht } from '../lib/format.js'

const STEPS = [
  { icon: QrCode, title: 'สร้างงาน รับป้าย QR', body: 'กรอกชื่องาน วันที่ และพร้อมเพย์ของเจ้าภาพ ได้ป้าย QR พร้อมพิมพ์ตั้งโต๊ะ' },
  { icon: HeartHandshake, title: 'แขกสแกน ใส่ชื่อ โอน', body: 'ไม่ต้องลงแอป แขกใส่ชื่อ เขียนคำอวยพร แล้วโอนเข้าบัญชีเจ้าภาพโดยตรง' },
  { icon: ListChecks, title: 'รายชื่อครบ อัตโนมัติ', body: 'ใครให้เท่าไร ยอดรวมเท่าไร เห็นทันที ไม่ต้องนั่งแกะซองจดทีละใบ' },
]

const FEATURES = [
  { icon: ShieldCheck, text: 'เงินเข้าบัญชีเจ้าภาพตรง เราไม่ได้ถือเงิน' },
  { icon: Printer, text: 'ป้าย QR สวย ๆ พิมพ์ได้ทันที' },
  { icon: FileSpreadsheet, text: 'ส่งออกรายชื่อเป็น Excel ไว้ช่วยงานคืน' },
  { icon: ListChecks, text: 'บันทึกซองกระดาษรวมไว้ที่เดียวกัน' },
]

export default function Landing() {
  return (
    <Layout>
      <section className="mx-auto max-w-5xl px-4 pb-16 pt-14 text-center sm:pt-20">
        <p className="mb-4 inline-block rounded-full border border-gold-100 bg-gold-50 px-4 py-1 text-sm font-medium text-gold-600">
          งานแต่ง · งานบวช · งานศพ · ขึ้นบ้านใหม่
        </p>
        <h1 className="text-4xl font-bold leading-tight sm:text-5xl">
          ซองช่วยงานดิจิทัล
          <br />
          <span className="text-gold-500">แขกสแกนจ่าย เจ้าภาพได้รายชื่อครบ</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-stone-600">
          เลิกนั่งแกะซองจดชื่อหลังงาน แขกโอนผ่านพร้อมเพย์เข้าบัญชีเจ้าภาพโดยตรง
          ระบบจดให้ว่าใครให้เท่าไร พร้อมคำอวยพร
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/host/new" className="btn-primary text-lg">สร้างงานของคุณ</Link>
          <Link to="/e/demo-wedding" className="btn-ghost text-lg">ลองเป็นแขก (ตัวอย่าง)</Link>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="mb-10 text-center text-2xl font-bold">ใช้งานง่ายใน 3 ขั้นตอน</h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <div key={s.title} className="card p-6">
                <div className="mb-4 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-50 text-gold-600">
                    <s.icon className="h-5 w-5" />
                  </span>
                  <span className="text-sm font-semibold text-stone-400">ขั้นที่ {i + 1}</span>
                </div>
                <h3 className="mb-2 text-lg font-semibold">{s.title}</h3>
                <p className="text-stone-600">{s.body}</p>
              </div>
            ))}
          </div>
          <ul className="mx-auto mt-10 grid max-w-3xl gap-3 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <li key={f.text} className="flex items-center gap-3 text-stone-700">
                <f.icon className="h-5 w-5 shrink-0 text-gold-500" />
                {f.text}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-5xl px-4 py-16">
        <h2 className="mb-2 text-center text-2xl font-bold">ราคาต่องาน จ่ายครั้งเดียว</h2>
        <p className="mb-10 text-center text-stone-500">ไม่มีค่าธรรมเนียมจากยอดซอง เงินเข้าบัญชีเจ้าภาพเต็มจำนวน</p>
        <div className="grid gap-6 sm:grid-cols-3">
          {PLANS.map((p) => (
            <div key={p.id} className={`card relative p-6 ${p.popular ? 'border-gold-400 ring-2 ring-gold-100' : ''}`}>
              {p.popular && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gold-500 px-3 py-0.5 text-xs font-semibold text-white">
                  ยอดนิยม
                </span>
              )}
              <h3 className="text-lg font-semibold">{p.name}</h3>
              <p className="mt-2 text-3xl font-bold">{baht(p.price)}</p>
              <p className="mb-4 text-sm text-stone-500">{p.guests}</p>
              <ul className="space-y-2 text-stone-700">
                {p.features.map((f) => <li key={f}>✓ {f}</li>)}
              </ul>
              <Link to={`/host/new?plan=${p.id}`} className={`${p.popular ? 'btn-primary' : 'btn-ghost'} mt-6 w-full`}>
                เลือกแพ็กนี้
              </Link>
            </div>
          ))}
        </div>
      </section>
    </Layout>
  )
}
