import { test, expect } from '@playwright/test'

// Golden tests: render each screen in a fixed state and compare it with the
// approved image. A failure means the screen changed; if the change is wanted,
// update the images with `npm run test:golden:update` and review the diff.

const NOW = new Date('2027-02-14T10:00:00+07:00')
const KEY = 'chuayngan:v1'
const t = (min) => NOW.getTime() - min * 60e3

// Fixed data so names, totals and times never drift between runs.
function demoData({ plan = 'standard', transfers = null } = {}) {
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
      slug: 'demo-wedding', type: 'wedding', title: 'งานแต่ง ต้น & ฝน', hosts: 'ต้น & ฝน', date: '2027-02-14',
      venue: 'โรงแรมตัวอย่าง กรุงเทพฯ', promptpay: '0812345678', accountName: 'นายตัวอย่าง ทดสอบ',
      plan, createdAt: t(600),
    }],
    gifts,
  }
}

async function open(page, path, data = demoData()) {
  await page.clock.setFixedTime(NOW)
  await page.addInitScript(([k, v]) => {
    // Seed once per test; later reloads keep what the page saved.
    if (!sessionStorage.getItem('golden-seeded')) {
      localStorage.setItem(k, v)
      sessionStorage.setItem('golden-seeded', '1')
    }
  }, [KEY, JSON.stringify(data)])
  await page.goto(path)
  // Web fonts change line heights; wait until every font has actually arrived.
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
}

const shot = (page, name) => expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true })

test.describe('หน้าแรก', () => {
  test('ซองปิด', async ({ page }) => {
    await open(page, '/')
    await shot(page, 'landing')
  })

  test('ซองเปิด', async ({ page }) => {
    await open(page, '/')
    await page.getByRole('button', { name: 'เปิดซองดูสมุดซอง' }).click()
    await expect(page.getByText('สมุดซอง', { exact: true }).first()).toBeVisible()
    await shot(page, 'landing-open')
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
    await open(page, '/host/events')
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
  const THEMES = ['ชมพูอิฐ', 'เขียวเสจ', 'ทองหม่น', 'น้ำตาลแดง', 'กรมท่า', 'เทาสงบ']

  test('หน้าป้าย', async ({ page }) => {
    await open(page, '/host/events/demo-wedding/sign')
    await shot(page, 'sign')
  })

  for (const [i, name] of THEMES.entries()) {
    test(`ธีม ${name}`, async ({ page }) => {
      await open(page, '/host/events/demo-wedding/sign')
      await page.getByRole('radio', { name: new RegExp(`^${name}`) }).check({ force: true })
      await expect(page.locator('article')).toHaveScreenshot(`sign-theme-${i + 1}.png`)
    })
  }
})

test('ไม่พบหน้า', async ({ page }) => {
  await open(page, '/e/no-such-event')
  await shot(page, 'not-found')
})
