// Event types. Each picks a default sign theme; funeral stays calm on purpose.
export const EVENT_TYPES = {
  wedding: {
    label: 'งานแต่งงาน',
    short: 'งานแต่ง',
    ribbon: 'งานมงคลสมรส',
    theme: 'clay',
    thanks: 'ขอบคุณที่มาร่วมยินดี',
    blessingHint: 'คำอวยพร',
    wishes: ['ขอให้รักกันนาน ๆ', 'สุขสันต์วันแต่งงาน', 'ขอให้มีความสุขมาก ๆ'],
    cta: 'สแกนเพื่อใส่ซอง',
  },
  ordination: {
    label: 'งานบวช',
    short: 'งานบวช',
    ribbon: 'งานอุปสมบท',
    theme: 'saffron',
    thanks: 'ขออนุโมทนาบุญที่มาร่วมงาน',
    blessingHint: 'ข้อความร่วมอนุโมทนา',
    wishes: ['ขออนุโมทนาบุญ', 'สาธุ ขอให้ได้บุญมาก ๆ', 'ขอให้บวชเรียนราบรื่น'],
    cta: 'สแกนเพื่อร่วมทำบุญ',
  },
  funeral: {
    label: 'งานศพ / งานบำเพ็ญกุศล',
    short: 'งานศพ',
    ribbon: 'งานบำเพ็ญกุศล',
    theme: 'slate',
    thanks: 'ขอบคุณที่มาร่วมไว้อาลัย',
    blessingHint: 'ข้อความไว้อาลัย',
    wishes: ['ขอแสดงความเสียใจ', 'ขอให้ไปสู่สุคติ', 'ขอให้ครอบครัวเข้มแข็ง'],
    cta: 'สแกนเพื่อร่วมทำบุญ',
  },
  other: {
    label: 'งานอื่น ๆ (ขึ้นบ้านใหม่ วันเกิด ฯลฯ)',
    short: 'งานอื่น ๆ',
    ribbon: 'ขอเชิญร่วมงาน',
    theme: 'sage',
    thanks: 'ขอบคุณที่มาร่วมงาน',
    blessingHint: 'ข้อความถึงเจ้าภาพ',
    wishes: ['ยินดีด้วยนะ', 'ขอให้มีความสุขมาก ๆ', 'ขอให้ร่ำรวย ๆ'],
    cta: 'สแกนเพื่อใส่ซอง',
  },
}

// Sign themes the host can pick. `decor` picks the ornament along the top edge.
export const SIGN_THEMES = [
  { id: 'clay', name: 'ชมพูอิฐ', flap: '#C8684F', trim: '#D9B572', decor: 'jasmine' },
  { id: 'sage', name: 'เขียวเสจ', flap: '#6E9A7E', trim: '#F3E3B8', decor: 'jasmine' },
  { id: 'saffron', name: 'ทองหม่น', flap: '#B8893E', trim: '#F3E3B8', decor: 'lotus' },
  { id: 'brick', name: 'น้ำตาลแดง', flap: '#8E4A3A', trim: '#D9B572', decor: 'dots' },
  { id: 'navy', name: 'กรมท่า', flap: '#3F5873', trim: '#D9B572', decor: 'dots' },
  { id: 'slate', name: 'เทาสงบ', flap: '#5E6670', trim: '#E6DED2', decor: 'lotus' },
]

export const themeFor = (event) =>
  SIGN_THEMES.find((t) => t.id === event?.signTheme) ||
  SIGN_THEMES.find((t) => t.id === (EVENT_TYPES[event?.type] || EVENT_TYPES.other).theme)

export const PLANS = [
  { id: 'basic', name: 'เริ่มต้น', price: 299, guests: 'แขกไม่เกิน 150 คน', features: ['หน้ารับซองของงาน', 'ป้าย QR พร้อมพิมพ์', 'สมุดซอง + ยอดรวม', 'ส่งออก Excel'] },
  { id: 'standard', name: 'มาตรฐาน', price: 590, guests: 'แขกไม่เกิน 500 คน', popular: true, features: ['ทุกอย่างในแพ็กเริ่มต้น', 'ตรวจสลิปอัตโนมัติ', 'จดซองกระดาษ', 'ส่งข้อความขอบคุณ'] },
  { id: 'premium', name: 'พรีเมียม', price: 990, guests: 'ไม่จำกัดแขก', features: ['ทุกอย่างในแพ็กมาตรฐาน', 'งานหลายคืน (สวด 3/5/7 คืน)', 'ธีมป้ายครบทุกแบบ', 'ผู้ช่วยดูแลหลายคน'] },
]
