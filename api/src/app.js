import path from 'node:path'
import express from 'express'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { authRouter, requireHost } from './auth.js'
import { eventsRouter } from './events.js'
import { publicRouter } from './public.js'
import { paymentsRouter, webhookRouter, omiseClient, slipokClient } from './payments.js'
import { errorHandler, HttpError } from './errors.js'

// Builds the app around a db and config, so tests can pass their own.
export function createApp({ db, config, fetchImpl = fetch, omise, slipok, rateLimit = true, log = console }) {
  const app = express()
  omise ??= omiseClient({ secretKey: config.omise.secretKey, fetchImpl })
  slipok ??= slipokClient({ ...config.slip, fetchImpl, log })

  app.disable('x-powered-by')
  app.set('trust proxy', 1)
  // The page loads Google Fonts, Omise's card form (script + iframe) and Omise's PromptPay QR image.
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        'script-src': ["'self'", 'https://cdn.omise.co'],
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
        'img-src': ["'self'", 'data:', 'blob:', 'https://api.omise.co', 'https://*.omise.co'],
        'frame-src': ['https://*.omise.co'],
        'connect-src': ["'self'", 'https://*.omise.co'],
      },
    },
  }))
  app.use(cookieParser())
  // Four sign photos at 600 KB each, base64-encoded, fit under this.
  app.use(express.json({ limit: '4mb' }))

  app.get('/api/health', (req, res) => res.json({ ok: true }))

  // What the web app should offer: which sign-in, which payment mode. Nothing secret.
  app.get('/api/options', (req, res) => res.json({
    login: { line: Boolean(config.line.channelId), dev: config.devLogin },
    payments: config.paymentMode,
    omisePublicKey: config.paymentMode === 'omise' ? config.omise.publicKey : null,
  }))

  // Webhooks come from Omise's servers, so they skip the browser-only check below.
  app.use('/api', webhookRouter({ db, config, omise }))

  // Every state-changing browser request must carry this header. Another site cannot
  // add a custom header without a CORS preflight, and we allow none, so this blocks CSRF.
  app.use((req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD') return next()
    if (req.get('x-requested-with') !== 'chuayngan') throw new HttpError(403, 'bad_origin')
    next()
  })

  app.use(authRouter({ db, config, fetchImpl }))
  app.use('/api', publicRouter({ db, limiter: rateLimit }))

  const host = requireHost(db)
  app.get('/api/me', host, (req, res) => res.json(req.user))
  app.use('/api', host, eventsRouter({ db }))
  app.use('/api', host, paymentsRouter({ db, config, omise, slipok, limiter: rateLimit, log }))

  // In production the API also serves the built web app (web/dist), so the site is
  // one origin: no CORS, and the session cookie just works.
  if (config.staticDir) {
    const dir = path.resolve(config.staticDir)
    const index = path.join(dir, 'index.html')
    app.use(express.static(dir, {
      index: false,
      setHeaders: (res, file) => res.set('cache-control', file.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache'),
    }))
    // Any other page address is a route inside the React app.
    app.get(/^\/(?!api\/|auth\/).*/, (req, res) => res.set('cache-control', 'no-cache').sendFile(index))
  }

  app.use((req, res) => res.status(404).json({ error: 'not_found' }))
  app.use(errorHandler(log))
  return app
}
