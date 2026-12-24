import { test, expect } from '@playwright/test'
import { fakeApi } from './fakeApi.js'

// Golden tests: render each screen in a fixed state and compare it with the
// approved image. A failure means the screen changed; if the change is wanted,
// update the images with `npm run test:golden:update` and review the diff.

const NOW = new Date('2027-02-14T10:00:00+07:00')
const t = (min) => NOW.getTime() - min * 60e3

// Fixed data so names, totals and times never drift between runs.
// Stand-in photos: plain SVG portraits, so the images never change between runs.
const PHOTO_COLORS = [['#C8684F', '#F3E3B8'], ['#6E9A7E', '#FAF6EF'], ['#3F5873', '#D9B572'], ['#B8893E', '#8E4A3A']]
const photos = (n) => PHOTO_COLORS.slice(0, n).map(([a, b], i) => ({
  id: `p${i}`, x: 50, y: 30,
  src: 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="300" height="400" fill="url(#g)"/><circle cx="150" cy="150" r="60" fill="#fff" opacity=".7"/><rect x="80" y="230" width="140" height="170" rx="40" fill="#fff" opacity=".7"/></svg>`),
}))

function demoData({ plan = 'standard', transfers = null, type = 'wedding', photoCount = 0, paid } = {}) {
  const gifts = transfers
    ? Array.from({ length: transfers }, (_, i) => ({
        id: `g${i}`, eventSlug: 'demo-wedding', name: `แขกคนที่ ${i + 1}`, amount: 500,
        message: i % 3 ? '' : 'ขอให้รักกันนาน ๆ', method: 'transfer', createdAt: t(transfers - i),
      }))
    : [
        { id: 'g1', eventSlug: 'demo-wedding', name: 'ป้าแดง (ข้างบ้าน)', amount: 1000, message: 'ขอให้รักกันนาน ๆ', method: 'transfer', createdAt: t(95) },
        { id: 'g2', eventSlug: 'demo-wedding', name: 'ทีมบัญชี บริษัท ก', amount: 3000, message: 'ยินดีด้วยนะ', method: 'transfer', createdAt: t(65) },
        { id: 'g3', eventSlug: 'demo-wedding', name: 'ลุงสมชาย', amount: 500, message: '', method: 'cash', createdAt: t(20) },
      ]
  return {
    events: [{
      slug: 'demo-wedding', type, title: 'งานแต่ง ต้น & ฝน', hosts: 'ต้น & ฝน', date: '2027-02-14',
      venue: 'โรงแรมตัวอย่าง กรุงเทพฯ', promptpay: '0812345678', accountName: 'นายตัวอย่าง ทดสอบ',
      plan, createdAt: t(600), photos: photos(photoCount), ...(paid === undefined ? {} : { paid }),
    }],
    gifts,
  }
}

// Each test gets its own fake API holding `data`. signedIn: host pages need a
// signed-in host; pass false to test the login page.
async function open(page, path, data = demoData(), { signedIn = true, payments } = {}) {
  await page.clock.setFixedTime(NOW)
  await fakeApi(page, data, { signedIn, payments })
  await page.goto(path)
  // Web fonts change line heights; wait until every font has actually arrived.
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
}

const shot = (page, name) => expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true })

test('หน้าแรก', async ({ page }) => {
  await open(page, '/')
  // The pictures load lazily; bring them all in before the full-page shot.
  await page.evaluate(() => Promise.all([...document.images].map((i) => { i.loading = 'eager'; return i.decode() })))
  await shot(page, 'landing')
})

test('ราคา เลือกแขก 1,000+', async ({ page }) => {
  await open(page, '/')
  await page.getByText('1,000+', { exact: true }).click()
  await expect(page.getByText('เหมาะกับงานแขก 1,000+ คน')).toBeVisible()
  await expect(page.locator('#pricing')).toHaveScreenshot('pricing-1000.png')
})

test.describe('เข้าสู่ระบบ และนโยบาย', () => {
  test('หน้าเจ้าภาพพาไปเข้าสู่ระบบก่อน', async ({ page }) => {
    await open(page, '/host/events/demo-wedding', demoData(), { signedIn: false })
    await expect(page).toHaveURL(/\/login\?next=%2Fhost%2Fevents%2Fdemo-wedding$/)
    await shot(page, 'login')
    await page.getByRole('button', { name: 'เข้าสู่ระบบด้วย LINE' }).click()
    await expect(page).toHaveURL(/\/host\/events\/demo-wedding$/)
  })

  test('นโยบายความเป็นส่วนตัว', async ({ page }) => {
    await open(page, '/privacy', demoData(), { signedIn: false })
    await shot(page, 'privacy')
  })

  test('เงื่อนไขการใช้บริการ', async ({ page }) => {
    await open(page, '/terms', demoData(), { signedIn: false })
    await shot(page, 'terms')
  })
})

test.describe('ชำระค่าบริการ', () => {
  test('งานที่ยังไม่จ่าย', async ({ page }) => {
    await open(page, '/host/events/demo-wedding/checkout', demoData({ paid: false }))
    await shot(page, 'checkout')
    await page.goto('/e/demo-wedding')
    await expect(page.getByText('ยังไม่เปิดรับซอง')).toBeVisible()
    await shot(page, 'guest-closed')
    await page.goto('/host/events/demo-wedding')
    await shot(page, 'dashboard-unpaid')
  })

  test('จ่ายแล้วแขกใส่ซองได้', async ({ page }) => {
    await open(page, '/host/events/demo-wedding/checkout', demoData({ paid: false }))
    await page.getByRole('button', { name: 'จ่าย ฿590' }).click()
    await expect(page).toHaveURL(/\/host\/events\/demo-wedding$/)
    await expect(page.getByText('ยังไม่ได้ชำระค่าบริการ')).toHaveCount(0)
    await page.goto('/e/demo-wedding')
    await expect(page.getByLabel('ชื่อของคุณ')).toBeVisible()
  })
})

test.describe('ชำระด้วยสลิป', () => {
  test('สแกนจ่าย แนบสลิป แล้วเปิดงาน', async ({ page }) => {
    await open(page, '/host/events/demo-wedding/checkout', demoData({ paid: false }), { payments: 'slip' })
    await expect(page.getByText('บัตรเครดิต')).toHaveCount(0)
    await page.getByRole('button', { name: 'จ่าย ฿590' }).click()
    await expect(page.getByRole('img', { name: 'QR พร้อมเพย์ ฿590' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'ตรวจสลิปและเปิดใช้งาน' })).toBeDisabled()
    await shot(page, 'checkout-slip')
    // A 2x2 PNG stands in for the slip photo.
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==', 'base64')
    await page.locator('input[type=file]').setInputFiles({ name: 'slip.png', mimeType: 'image/png', buffer: png })
    await page.getByRole('button', { name: 'ตรวจสลิปและเปิดใช้งาน' }).click()
    await expect(page).toHaveURL(/\/host\/events\/demo-wedding$/)
    await expect(page.getByText('ยังไม่ได้ชำระค่าบริการ')).toHaveCount(0)
  })
})

test.describe('หน้าแขก', () => {
  test('ขั้น 1 ชื่อและคำอวยพร', async ({ page }) => {
    await open(page, '/e/demo-wedding')
    await page.getByLabel('ชื่อของคุณ').fill('ป้าแดง')
    await page.getByRole('button', { name: 'ขอให้รักกันนาน ๆ' }).click()
    await shot(page, 'guest-1-name')
  })

  test('ขั้น 2 โอน', async ({ page }) => {
    await open(page, '/e/demo-wedding')
    await page.getByLabel('ชื่อของคุณ').fill('ป้าแดง')
    await page.getByRole('button', { name: 'ถัดไป ใส่ซอง' }).click()
    await page.getByRole('button', { name: '1,000', exact: true }).click()
    await shot(page, 'guest-2-pay')
  })

  test('ขั้น 3 และ 4 แนบสลิปแล้วส่งซอง', async ({ page }) => {
    await open(page, '/e/demo-wedding')
    await page.getByLabel('ชื่อของคุณ').fill('ป้าแดง')
    await page.getByRole('button', { name: 'ขอให้รักกันนาน ๆ' }).click()
    await page.getByRole('button', { name: 'ถัดไป ใส่ซอง' }).click()
    await page.getByRole('button', { name: '1,000', exact: true }).click()
    await page.getByRole('button', { name: 'โอนแล้ว ถัดไป' }).click()
    await shot(page, 'guest-3-slip-empty')
    // 1x1 cream PNG stands in for a slip photo.
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4/+0zAAXQAudTWVv6AAAAAElFTkSuQmCC', 'base64')
    await page.locator('input[type=file]').setInputFiles({ name: 'slip.png', mimeType: 'image/png', buffer: png })
    await expect(page.getByText('แนบสลิปแล้ว')).toBeVisible()
    await shot(page, 'guest-3-slip-attached')
    await page.getByRole('button', { name: 'ส่งซอง' }).click()
    await expect(page.getByText('ใส่ซองเรียบร้อย')).toBeVisible()
    await shot(page, 'guest-4-done')
  })
})

test.describe('ฝั่งเจ้าภาพ', () => {
  test('รายการงาน', async ({ page }) => {
    await open(page, '/host')
    await expect(page.getByRole('heading', { name: 'งานของฉัน' })).toBeVisible()
    await shot(page, 'host-events')
  })

  test('สร้างงาน', async ({ page }) => {
    await open(page, '/host/new')
    await shot(page, 'host-new')
  })

  test('แดชบอร์ด', async ({ page }) => {
    await open(page, '/host/events/demo-wedding')
    await shot(page, 'dashboard')
  })

  test('กล่องยืนยันลบ', async ({ page }) => {
    await open(page, '/host/events/demo-wedding')
    await page.getByRole('button', { name: 'ลบ ลุงสมชาย' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page).toHaveScreenshot('dashboard-delete.png')
  })

  test('ใกล้เต็มแพ็ก', async ({ page }) => {
    await open(page, '/host/events/demo-wedding', demoData({ plan: 'basic', transfers: 125 }))
    await expect(page.getByText('ใกล้เต็มแพ็กเริ่มต้นแล้ว')).toBeVisible()
    await expect(page).toHaveScreenshot('dashboard-quota-near.png')
  })

  test('เกินแพ็กและกล่องอัปเกรด', async ({ page }) => {
    await open(page, '/host/events/demo-wedding', demoData({ plan: 'basic', transfers: 155 }))
    await expect(page.getByText('แขกโอนเกินแพ็กเริ่มต้นแล้ว 5 ซอง')).toBeVisible()
    // Hidden names must never reach the page.
    for (const n of [151, 152, 153, 154, 155]) await expect(page.getByText(`แขกคนที่ ${n}`, { exact: true })).toHaveCount(0)
    await expect(page.getByText('แขกคนที่ 150', { exact: true }).first()).toBeAttached()
    await expect(page).toHaveScreenshot('dashboard-quota-over.png')
    await page.getByRole('button', { name: /อัปเกรด จ่ายแค่ส่วนต่าง/ }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page).toHaveScreenshot('dashboard-upgrade-dialog.png')
  })
})

test.describe('ป้าย QR', () => {
  const THEMES = ['แดงเลือดนก', 'เขียวเสจ', 'ทองหม่น', 'น้ำตาลแดง', 'กรมท่า', 'เทาสงบ']

  test('หน้าป้าย', async ({ page }) => {
    await open(page, '/host/events/demo-wedding/sign')
    await shot(page, 'sign')
  })

  for (const [i, name] of THEMES.entries()) {
    test(`ธีม ${name}`, async ({ page }) => {
      await open(page, '/host/events/demo-wedding/sign')
      await page.getByRole('radio', { name: new RegExp(`^${name}`) }).check({ force: true })
      await expect(page.locator('figure article')).toHaveScreenshot(`sign-theme-${i + 1}.png`)
    })
  }

  // Photo layouts per event type, and the plan limit (basic shows one photo only).
  const PHOTO_CASES = [
    ['งานแต่ง 1 รูป', { type: 'wedding', plan: 'premium', photoCount: 1 }, 'sign-photos-wedding-1'],
    ['งานแต่ง 2 รูป', { type: 'wedding', plan: 'premium', photoCount: 2 }, 'sign-photos-wedding-2'],
    ['งานแต่ง 4 รูป', { type: 'wedding', plan: 'premium', photoCount: 4 }, 'sign-photos-wedding-4'],
    ['งานบวช 3 รูป', { type: 'ordination', plan: 'premium', photoCount: 3 }, 'sign-photos-ordination-3'],
    ['งานศพ 1 รูป', { type: 'funeral', plan: 'premium', photoCount: 4 }, 'sign-photos-funeral'],
    ['แพ็กเริ่มต้นเห็นแค่ 1 รูป', { type: 'wedding', plan: 'basic', photoCount: 4 }, 'sign-photos-basic'],
  ]
  for (const [name, opts, file] of PHOTO_CASES) {
    test(`รูปบนป้าย ${name}`, async ({ page }) => {
      await open(page, '/host/events/demo-wedding/sign', demoData(opts))
      await expect(page.locator('figure article img').first()).toBeVisible()
      await expect(page).toHaveScreenshot(`${file}.png`, { fullPage: true })
    })
  }

  // Each print size: the preview on screen, then exactly what goes to the printer.
  const SIZES = [['a6', 'การ์ดโต๊ะแขก'], ['a5', 'ป้ายโต๊ะรับซอง'], ['tent', 'ป้ายพับตั้งโต๊ะ'], ['a4', 'ป้ายหน้างาน'], ['a3', 'ป้ายตั้งขาหน้าทางเข้า']]
  for (const [id, name] of SIZES) {
    test(`ขนาด ${name}`, async ({ page }) => {
      await open(page, '/host/events/demo-wedding/sign', demoData({ plan: 'premium', photoCount: 2 }))
      await page.getByRole('radio', { name: new RegExp(`^${name}`) }).check({ force: true })
      await expect(page.locator(`figure[data-size="${id}"]`)).toHaveScreenshot(`sign-size-${id}.png`)
      await page.emulateMedia({ media: 'print' })
      await expect(page.locator(`[data-print="${id}"]`)).toHaveScreenshot(`sign-print-${id}.png`)
    })
  }
})

test('หน้าทดลอง ไม่ต้องล็อกอินและไม่ส่งข้อมูล', async ({ page }) => {
  const sent = []
  page.on('request', (r) => { if (r.method() === 'POST') sent.push(r.url()) })
  await open(page, '/', demoData(), { signedIn: false })
  await page.getByRole('link', { name: 'ลองใส่ซองดูก่อน' }).click()
  await expect(page).toHaveURL(/\/e\/demo$/)
  await page.getByLabel('ชื่อของคุณ').fill('ป้าแดง')
  await page.getByRole('button', { name: 'ขอให้รักกันนาน ๆ' }).click()
  await page.getByRole('button', { name: 'ถัดไป ใส่ซอง' }).click()
  await page.getByRole('button', { name: '1,000', exact: true }).click()
  await expect(page.getByText('สแกนจ่ายด้วยพร้อมเพย์')).toHaveCount(0)
  await shot(page, 'demo-2-pay')
  await page.getByRole('button', { name: 'ถัดไป', exact: true }).click()
  await page.getByRole('button', { name: 'ส่งซอง' }).click()
  await expect(page.getByText('฿3,500')).toBeVisible()
  await shot(page, 'demo-4-book')
  expect(sent).toEqual([])
  await page.getByRole('link', { name: 'สร้างของงานคุณ ฟรี' }).click()
  await expect(page).toHaveURL(/\/login\?next=/)
})

test('ไม่พบหน้า', async ({ page }) => {
  await open(page, '/e/no-such-event')
  await shot(page, 'not-found')
})
