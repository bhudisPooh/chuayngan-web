// Event types and their look. Funeral stays calm and monochrome on purpose.
export const EVENT_TYPES = {
  wedding: {
    label: 'งานแต่งงาน',
    short: 'งานแต่ง',
    accent: 'bg-rose-500',
    soft: 'bg-rose-50 text-rose-700 border-rose-200',
    thanks: 'ขอบคุณที่มาร่วมแสดงความยินดี',
    blessingHint: 'อวยพรคู่บ่าวสาว',
  },
  ordination: {
    label: 'งานบวช',
    short: 'งานบวช',
    accent: 'bg-amber-500',
    soft: 'bg-amber-50 text-amber-800 border-amber-200',
    thanks: 'ขออนุโมทนาบุญที่มาร่วมงาน',
    blessingHint: 'ข้อความร่วมอนุโมทนา',
  },
  funeral: {
    label: 'งานศพ / งานบำเพ็ญกุศล',
    short: 'งานศพ',
    accent: 'bg-stone-600',
    soft: 'bg-stone-100 text-stone-700 border-stone-300',
    thanks: 'ขอบคุณที่มาร่วมไว้อาลัย',
    blessingHint: 'ข้อความไว้อาลัย',
  },
  other: {
    label: 'งานอื่น ๆ (ขึ้นบ้านใหม่ วันเกิด ฯลฯ)',
    short: 'งานอื่น ๆ',
    accent: 'bg-gold-500',
    soft: 'bg-gold-50 text-gold-600 border-gold-100',
    thanks: 'ขอบคุณที่มาร่วมงาน',
    blessingHint: 'ข้อความถึงเจ้าภาพ',
  },
}

export const PLANS = [
  { id: 'basic', name: 'เริ่มต้น', price: 299, guests: 'แขกไม่เกิน 150 คน', features: ['หน้ารับซองของงาน', 'ป้าย QR พร้อมพิมพ์', 'รายชื่อ + ยอดรวม', 'ส่งออก Excel'] },
  { id: 'standard', name: 'มาตรฐาน', price: 590, guests: 'แขกไม่เกิน 500 คน', popular: true, features: ['ทุกอย่างในแพ็กเริ่มต้น', 'ตรวจสลิปอัตโนมัติ', 'บันทึกซองกระดาษ', 'ส่งข้อความขอบคุณ'] },
  { id: 'premium', name: 'พรีเมียม', price: 990, guests: 'ไม่จำกัดแขก', features: ['ทุกอย่างในแพ็กมาตรฐาน', 'งานหลายคืน (สวด 3/5/7 คืน)', 'ธีมป้ายพรีเมียม', 'ผู้ช่วยดูแลหลายคน'] },
]
