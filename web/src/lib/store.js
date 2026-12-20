// Temporary data layer: keeps events and gifts in localStorage until the API exists.
// Every function here maps to a future API call, so pages need not change later.

const KEY = 'chuayngan:v1'

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY))
    if (data && data.events) return data
  } catch {
    // fall through to seed
  }
  return seed()
}

function save(data) {
  localStorage.setItem(KEY, JSON.stringify(data))
}

function uid() {
  return Math.random().toString(36).slice(2, 10)
}

function seed() {
  const data = {
    events: [
      {
        slug: 'demo-wedding',
        type: 'wedding',
        title: 'งานแต่ง ต้น & ฝน',
        hosts: 'ต้น & ฝน',
        date: '2027-02-14',
        venue: 'โรงแรมตัวอย่าง กรุงเทพฯ',
        promptpay: '0812345678',
        accountName: 'นายตัวอย่าง ทดสอบ',
        plan: 'standard',
        createdAt: Date.now(),
      },
    ],
    gifts: [
      { id: uid(), eventSlug: 'demo-wedding', name: 'ป้าแดง (ข้างบ้าน)', amount: 1000, message: 'ขอให้รักกันนาน ๆ', method: 'transfer', createdAt: Date.now() - 3600e3 },
      { id: uid(), eventSlug: 'demo-wedding', name: 'ทีมบัญชี บริษัท ก', amount: 3000, message: 'ยินดีด้วยนะ', method: 'transfer', createdAt: Date.now() - 1800e3 },
      { id: uid(), eventSlug: 'demo-wedding', name: 'ลุงสมชาย', amount: 500, message: '', method: 'cash', createdAt: Date.now() - 600e3 },
    ],
  }
  save(data)
  return data
}

export function listEvents() {
  return load().events.sort((a, b) => b.createdAt - a.createdAt)
}

export function getEvent(slug) {
  return load().events.find((e) => e.slug === slug) || null
}

export function createEvent(input) {
  const data = load()
  const base = (input.slugHint || 'event').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event'
  const slug = `${base}-${uid().slice(0, 4)}`
  const event = { ...input, slug, createdAt: Date.now() }
  delete event.slugHint
  data.events.push(event)
  save(data)
  return event
}

export function updateEvent(slug, patch) {
  const data = load()
  const ev = data.events.find((e) => e.slug === slug)
  if (!ev) return null
  Object.assign(ev, patch)
  save(data)
  return ev
}

export function listGifts(eventSlug) {
  return load().gifts.filter((g) => g.eventSlug === eventSlug).sort((a, b) => b.createdAt - a.createdAt)
}

export function addGift(eventSlug, gift) {
  const data = load()
  const row = { id: uid(), eventSlug, createdAt: Date.now(), ...gift }
  data.gifts.push(row)
  save(data)
  return row
}

export function removeGift(id) {
  const data = load()
  data.gifts = data.gifts.filter((g) => g.id !== id)
  save(data)
}

export function resetDemo() {
  localStorage.removeItem(KEY)
}
