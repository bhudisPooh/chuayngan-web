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
    frame: 'polaroid',
    maxPhotos: 4,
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
    frame: 'round',
    maxPhotos: 4,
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
    // One portrait only, plain frame with a black ribbon: no playful layouts here.
    frame: 'memorial',
    maxPhotos: 1,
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
    frame: 'polaroid',
    maxPhotos: 4,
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

// Print sizes. A6/A5/A4/A3 share one portrait layout scaled by `zoom` (same paper ratio);
// the tent card has its own landscape layout, printed twice on A4 and folded.
export const SIGN_SIZES = [
  {
    id: 'a6', name: 'การ์ดโต๊ะแขก', paper: 'A6', short: 'A6 ×4', dims: '10.5 × 14.8 ซม. พิมพ์ 4 ใบบน A4',
    fit: 'วางทุกโต๊ะจัดเลี้ยงหรือโต๊ะจีน แขกใส่ซองได้จากที่นั่ง ไม่ต้องเดินไปต่อคิว ตัดตามเส้นแล้วเสียบขาตั้งการ์ด',
    page: 'A4 portrait', zoom: Math.SQRT1_2, perSheet: 4,
  },
  {
    id: 'a5', name: 'ป้ายโต๊ะรับซอง', paper: 'A5', short: 'A5', dims: '14.8 × 21 ซม.',
    fit: 'วางข้างกล่องรับซอง ใส่กรอบรูปตั้งโต๊ะขนาด A5 ได้พอดี',
    page: 'A5 portrait', zoom: 1,
  },
  {
    id: 'tent', name: 'ป้ายพับตั้งโต๊ะ', paper: 'A4 พับครึ่ง', short: 'A4 พับ', dims: 'หน้าละ 21 × 14.8 ซม.',
    fit: 'พับครึ่งแล้วตั้งได้เอง ไม่ต้องมีกรอบหรือขาตั้ง เห็น QR ทั้งสองฝั่ง เหมาะกับโต๊ะที่แขกเข้ามาได้ทั้งสองทาง',
    page: 'A4 portrait', tent: true,
  },
  {
    id: 'a4', name: 'ป้ายหน้างาน', paper: 'A4', short: 'A4', dims: '21 × 29.7 ซม.',
    fit: 'แปะผนัง ประตู หรือบอร์ดหน้างาน แขกเห็นตั้งแต่เดินเข้ามา',
    page: 'A4 portrait', zoom: Math.SQRT2,
  },
  {
    id: 'a3', name: 'ป้ายตั้งขาหน้าทางเข้า', paper: 'A3', short: 'A3', dims: '29.7 × 42 ซม.',
    fit: 'วางบนขาตั้งหน้าทางเข้า QR ใหญ่ สแกนได้จากระยะราว 1 เมตร พิมพ์ที่ร้านถ่ายเอกสารได้',
    page: 'A3 portrait', zoom: 2,
  },
]
export const sizeFor = (event) => SIGN_SIZES.find((s) => s.id === event?.signSize) || SIGN_SIZES[1]

export const themeFor = (event) =>
  SIGN_THEMES.find((t) => t.id === event?.signTheme) ||
  SIGN_THEMES.find((t) => t.id === (EVENT_TYPES[event?.type] || EVENT_TYPES.other).theme)

export const PLANS = [
  // `soon` marks features not built yet: shown as "เร็ว ๆ นี้" so nobody pays for them today.
  {
    id: 'basic', name: 'เริ่มต้น', price: 299, quota: 150, photos: 1, guests: 'แขกไม่เกิน 150 คน',
    features: [{ t: 'หน้ารับซองของงาน' }, { t: 'ป้าย QR 5 ขนาด 6 ธีม' }, { t: 'รูปบนป้าย 1 รูป' }, { t: 'สมุดซอง + จดซองกระดาษ' }, { t: 'ส่งออก Excel' }],
  },
  {
    id: 'standard', name: 'มาตรฐาน', price: 590, quota: 500, photos: 3, guests: 'แขกไม่เกิน 500 คน', popular: true,
    features: [{ t: 'ทุกอย่างในแพ็กเริ่มต้น' }, { t: 'รูปบนป้าย 3 รูป' }, { t: 'ตรวจสลิปอัตโนมัติ', soon: true }, { t: 'ส่งข้อความขอบคุณแขก', soon: true }],
  },
  {
    id: 'premium', name: 'พรีเมียม', price: 990, quota: Infinity, photos: 4, guests: 'ไม่จำกัดแขก',
    features: [{ t: 'ทุกอย่างในแพ็กมาตรฐาน' }, { t: 'รูปบนป้าย 4 รูป' }, { t: 'งานหลายคืน (สวด 3/5/7 คืน)', soon: true }, { t: 'ผู้ช่วยดูแลหลายคน', soon: true }],
  },
]

export const NEAR_QUOTA = 0.8

// Photos on the sign: the plan sets how many, the event type can lower it
// (a funeral sign carries one portrait only).
export function photoLimit(event) {
  const type = EVENT_TYPES[event?.type] || EVENT_TYPES.other
  return Math.min(planFor(event).photos, type.maxPhotos)
}

export function planFor(event) {
  return PLANS.find((p) => p.id === event?.plan) || PLANS[0]
}

// Guests never get blocked: over-quota envelopes are still accepted, and the
// total always counts them. Only the names past the quota stay hidden from the
// host until they upgrade. Paper envelopes the host typed in never count.
export function quotaStatus(event, gifts) {
  const plan = planFor(event)
  const transfers = gifts.filter((g) => g.method === 'transfer').sort((a, b) => a.createdAt - b.createdAt)
  const locked = new Set(transfers.slice(plan.quota === Infinity ? transfers.length : plan.quota).map((g) => g.id))
  const used = transfers.length
  return {
    plan,
    used,
    quota: plan.quota,
    locked,
    over: locked.size > 0,
    near: plan.quota !== Infinity && used >= Math.ceil(plan.quota * NEAR_QUOTA),
    upgrades: PLANS.filter((p) => p.price > plan.price).map((p) => ({ ...p, diff: p.price - plan.price })),
  }
}
