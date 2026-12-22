// Business rules shared by the web app and the API, so the price a host sees is
// the price they are charged, and the quota the page shows is the one enforced.
// Plain ES module, no dependencies.

// `soon` marks features not built yet: shown as "เร็ว ๆ นี้" so nobody pays for them today.
export const PLANS = [
  // Free: the event opens at once, guests are never blocked, but the host sees
  // only the first 10 transfer names (totals stay complete). Upgrade = full price.
  {
    id: 'free', name: 'ฟรี', price: 0, quota: 10, photos: 0, guests: 'เห็นชื่อแขก 10 คนแรก',
    features: [{ t: 'หน้ารับซองของงาน' }, { t: 'ป้าย QR 5 ขนาด 6 ธีม' }, { t: 'สมุดซอง เห็นชื่อ 10 ซองแรก' }, { t: 'ยอดรวมเห็นครบทุกซอง' }],
  },
  {
    id: 'basic', name: 'เริ่มต้น', price: 299, quota: 150, photos: 1, guests: 'แขกไม่เกิน 150 คน',
    features: [{ t: 'หน้ารับซองของงาน' }, { t: 'ป้าย QR 5 ขนาด 6 ธีม' }, { t: 'รูปบนป้าย 1 รูป' }, { t: 'สมุดซอง + จดซองกระดาษ' }, { t: 'ส่งออก Excel' }],
  },
  {
    id: 'standard', name: 'มาตรฐาน', price: 590, quota: 500, photos: 3, guests: 'แขกไม่เกิน 500 คน',
    features: [{ t: 'ทุกอย่างในแพ็กเริ่มต้น' }, { t: 'รูปบนป้าย 3 รูป (งานศพ 1 รูป)' }, { t: 'ตรวจสลิปอัตโนมัติ', soon: true }, { t: 'ส่งข้อความขอบคุณแขก', soon: true }],
  },
  {
    id: 'premium', name: 'พรีเมียม', price: 990, quota: Infinity, photos: 4, guests: 'ไม่จำกัดแขก',
    features: [{ t: 'ทุกอย่างในแพ็กมาตรฐาน' }, { t: 'รูปบนป้าย 4 รูป (งานศพ 1 รูป)' }, { t: 'งานหลายคืน (สวด 3/5/7 คืน)', soon: true }, { t: 'ผู้ช่วยดูแลหลายคน', soon: true }],
  },
]

export const NEAR_QUOTA = 0.8

export const EVENT_TYPE_IDS = ['wedding', 'ordination', 'funeral', 'other']
// A funeral sign carries one portrait only, whatever the plan.
export const MAX_PHOTOS_BY_TYPE = { wedding: 4, ordination: 4, funeral: 1, other: 4 }
export const SIGN_THEME_IDS = ['clay', 'sage', 'saffron', 'brick', 'navy', 'slate']
export const SIGN_SIZE_IDS = ['a6', 'a5', 'tent', 'a4', 'a3']

export const PAID_PLANS = PLANS.filter((p) => p.price > 0)
export const isFree = (plan) => plan?.price === 0

export function planFor(event) {
  return PLANS.find((p) => p.id === event?.plan) || PAID_PLANS[0]
}

export function photoLimit(event) {
  return Math.min(planFor(event).photos, MAX_PHOTOS_BY_TYPE[event?.type] ?? 4)
}

// Guests never get blocked: over-quota envelopes are still accepted, and the
// total always counts them. Only the names past the quota stay hidden from the
// host until they upgrade. Paper envelopes the host typed in never count.
export function quotaStatus(event, gifts) {
  const plan = planFor(event)
  const transfers = gifts.filter((g) => g.method === 'transfer').sort((a, b) => a.createdAt - b.createdAt || String(a.id).localeCompare(String(b.id)))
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

// PromptPay id: a 10-digit phone number or a 13-digit national / tax id.
export const isPromptpay = (s) => /^(\d{10}|\d{13})$/.test(String(s || ''))

// Guests' slip images are erased this many days after the event.
export const SLIP_KEEP_DAYS = 90
// The guest book itself (names, wishes, amounts) is erased this many years after the event.
export const BOOK_KEEP_YEARS = 1
