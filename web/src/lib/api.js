// Talks to the API on the same origin (Vite proxies /api and /auth in dev).
// The session lives in an httpOnly cookie, so nothing here ever sees a token.

export class ApiError extends Error {
  constructor(status, code, details) {
    super(code)
    this.status = status
    this.code = code
    this.details = details
  }
}

// A random id for this phone, so the anti-spam limit counts phones, not the
// shared Wi-Fi of a whole wedding hall. It identifies nothing about the guest.
function deviceId() {
  try {
    let id = localStorage.getItem('cn-device')
    if (!id) { id = crypto.randomUUID(); localStorage.setItem('cn-device', id) }
    return id
  } catch {
    return undefined
  }
}

async function call(method, path, body, extra = {}) {
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: {
      // The API refuses writes without this header (CSRF guard).
      'x-requested-with': 'chuayngan',
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...Object.fromEntries(Object.entries(extra).filter(([, v]) => v)),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const data = res.headers.get('content-type')?.includes('json') ? await res.json() : null
  if (!res.ok) throw new ApiError(res.status, data?.error || 'server_error', data?.details)
  return data
}

const get = (p) => call('GET', p)
const post = (p, b = {}) => call('POST', p, b)
const enc = encodeURIComponent

export const api = {
  options: () => get('/api/options'),
  me: () => get('/api/me'),
  devLogin: () => post('/auth/dev-login'),
  logout: () => post('/auth/logout'),

  events: () => get('/api/events'),
  event: (slug) => get(`/api/events/${enc(slug)}`),
  createEvent: (input) => post('/api/events', input),
  updateEvent: (slug, patch) => call('PATCH', `/api/events/${enc(slug)}`, patch),
  deleteEvent: (slug) => call('DELETE', `/api/events/${enc(slug)}`),

  guestBook: (slug) => get(`/api/events/${enc(slug)}/gifts`),
  addCash: (slug, gift) => post(`/api/events/${enc(slug)}/gifts`, gift),
  removeGift: (slug, id) => call('DELETE', `/api/events/${enc(slug)}/gifts/${enc(id)}`),
  exportUrl: (slug) => `/api/events/${enc(slug)}/export.csv`,
  slipUrl: (slug, id) => `/api/events/${enc(slug)}/gifts/${enc(id)}/slip`,

  checkout: (slug, body) => post(`/api/events/${enc(slug)}/checkout`, body),
  upgrade: (slug, body) => post(`/api/events/${enc(slug)}/upgrade`, body),
  payment: (slug, id) => get(`/api/events/${enc(slug)}/payments/${enc(id)}`),
  paySlip: (slug, id, slip) => post(`/api/events/${enc(slug)}/payments/${enc(id)}/slip`, { slip }),

  publicEvent: (slug) => get(`/api/public/events/${enc(slug)}`),
  sendGift: (slug, gift) => call('POST', `/api/public/events/${enc(slug)}/gifts`, gift, { 'x-device': deviceId() }),
}

// Thai message for an API error, for toasts.
export function errorText(e) {
  if (!(e instanceof ApiError)) return 'เชื่อมต่อไม่ได้ ลองใหม่อีกครั้ง'
  return {
    sign_in_required: 'กรุณาเข้าสู่ระบบใหม่',
    invalid: 'ข้อมูลไม่ถูกต้อง ตรวจอีกครั้ง',
    too_large: 'รูปใหญ่เกินไป',
    too_many_photos: 'รูปเกินจำนวนที่แพ็กนี้ใส่ได้',
    too_many_requests: 'ส่งถี่เกินไป รอสักครู่แล้วลองใหม่',
    event_not_open: 'งานนี้ยังไม่เปิดรับซอง',
    already_paid: 'งานนี้ชำระค่าบริการแล้ว',
    upgrade_required: 'ต้องอัปเกรดแพ็กก่อน',
    payments_not_ready: 'ยังไม่เปิดรับชำระเงิน ลองใหม่ภายหลัง',
    payment_provider_error: 'ระบบรับชำระเงินขัดข้อง ลองใหม่อีกครั้ง',
    slip_used: 'สลิปนี้ใช้ไปแล้ว แนบสลิปของรายการนี้',
    slip_wrong_amount: 'ยอดในสลิปไม่ตรงกับยอดที่ต้องจ่าย',
    slip_wrong_receiver: 'สลิปนี้ไม่ได้โอนเข้าบัญชีช่วยงาน',
    promptpay_locked: 'มีแขกโอนเข้าบัญชีนี้แล้ว จึงเปลี่ยนพร้อมเพย์หรือชื่อบัญชีไม่ได้',
    slip_invalid: 'อ่านสลิปไม่ได้ หรือธนาคารไม่พบรายการนี้ ลองแนบรูปสลิปที่ชัดขึ้น',
    slip_check_busy: 'ธนาคารยังไม่ยืนยัน รอ 1–2 นาทีแล้วแนบใหม่',
    payment_closed: 'รายการนี้ปิดไปแล้ว กดจ่ายใหม่อีกครั้ง',
    method_not_available: 'ตอนนี้รับเฉพาะพร้อมเพย์',
    not_found: 'ไม่พบข้อมูล',
  }[e.code] || 'เกิดข้อผิดพลาด ลองใหม่อีกครั้ง'
}
