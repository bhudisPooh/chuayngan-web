import { z } from 'zod'
import { HttpError } from './errors.js'
import { EVENT_TYPE_IDS, SIGN_THEME_IDS, SIGN_SIZE_IDS, PLANS, PAID_PLANS } from '../../shared/rules.js'

export function parse(schema, data) {
  const r = schema.safeParse(data)
  if (!r.success) throw new HttpError(400, 'invalid', r.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })))
  return r.data
}

const text = (max) => z.string().trim().max(max)
// A JPEG/PNG data URL no bigger than `kb` once decoded.
const imageDataUrl = (kb) =>
  z.string().regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, 'must be a jpeg, png or webp data url')
    .refine((s) => (s.length - s.indexOf(',') - 1) * 0.75 <= kb * 1024, `image larger than ${kb} KB`)

export const promptpay = z.string().transform((s) => s.replace(/\D/g, '')).refine((s) => /^(\d{10}|\d{13})$/.test(s), 'must be 10 or 13 digits')

export const newEvent = z.object({
  type: z.enum(EVENT_TYPE_IDS),
  title: text(120).min(1),
  hosts: text(80).default(''),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  venue: text(160).default(''),
  promptpay,
  accountName: text(120).min(1),
  plan: z.enum(PLANS.map((p) => p.id)),
})

export const photo = z.object({
  id: z.string().regex(/^[a-z0-9_-]{1,32}$/i),
  // The web app shrinks photos to 1200px JPEG first, usually well under this.
  src: imageDataUrl(600),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
})

// The plan is not here on purpose: it only changes through a paid upgrade.
export const eventPatch = z.object({
  title: text(120).min(1),
  hosts: text(80),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  venue: text(160),
  promptpay,
  accountName: text(120).min(1),
  signTheme: z.enum(SIGN_THEME_IDS),
  signSize: z.enum(SIGN_SIZE_IDS),
  photos: z.array(photo).max(4),
}).partial().strict()

export const guestGift = z.object({
  name: text(80).min(1),
  message: text(300).default(''),
  amount: z.number().positive().max(1_000_000).multipleOf(0.01),
  slip: imageDataUrl(1500).optional(),
})

export const cashGift = z.object({
  name: text(80).min(1),
  message: text(300).default(''),
  amount: z.number().positive().max(1_000_000).multipleOf(0.01),
})

const payment = z.object({
  method: z.enum(['promptpay', 'card']),
  // Omise.js card token, made in the browser so card numbers never reach us.
  token: z.string().regex(/^tokn_[A-Za-z0-9_]+$/).optional(),
}).refine((b) => b.method !== 'card' || b.token, { message: 'card payments need a token', path: ['token'] })

// Before the first payment the host may still switch plans at checkout.
export const checkout = payment.and(z.object({ plan: z.enum(PAID_PLANS.map((p) => p.id)).optional() }))
export const upgrade = payment.and(z.object({ plan: z.enum(PAID_PLANS.map((p) => p.id)) }))

// The PromptPay transfer slip a host uploads to pay a service fee.
export const slipUpload = z.object({ slip: imageDataUrl(1500) })
