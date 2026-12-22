// All settings come from the environment (see .env.example). Secrets are never logged.
// Values pasted into a dashboard often carry a stray space or newline: trim them.
const env = Object.fromEntries(Object.entries(process.env).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]))
const bool = (v) => v === '1' || v === 'true'

export const config = {
  env: env.NODE_ENV || 'development',
  port: Number(env.PORT || 8787),
  // postgres://… for Supabase; anything else is a PGlite path (file:./data/dev) or memory://
  databaseUrl: env.DATABASE_URL || 'file:./data/dev',
  // The web app's origin: login redirects back here, and cookies are scoped to it.
  appOrigin: env.APP_ORIGIN || 'http://localhost:5174',
  // Built web app to serve from the same server (production). Unset in dev: Vite serves it.
  staticDir: env.STATIC_DIR || '',
  cookieSecure: env.COOKIE_SECURE ? bool(env.COOKIE_SECURE) : env.NODE_ENV === 'production',
  // Lets the "LINE" button sign in a demo host without LINE. Never in production.
  devLogin: env.DEV_LOGIN ? bool(env.DEV_LOGIN) : env.NODE_ENV !== 'production',
  line: {
    channelId: env.LINE_CHANNEL_ID || '',
    channelSecret: env.LINE_CHANNEL_SECRET || '',
    callbackUrl: env.LINE_CALLBACK_URL || 'http://localhost:5174/auth/line/callback',
  },
  // demo: payments succeed at once without money. omise: real charges.
  // slip: PromptPay to our own account, slip checked by SlipOK.
  paymentMode: env.PAYMENT_MODE || 'demo',
  slip: {
    branchId: env.SLIPOK_BRANCH_ID || '',
    apiKey: env.SLIPOK_API_KEY || '',
    // Our PromptPay (phone or national ID) that service fees are paid into, and the name on it.
    promptpay: (env.BILLING_PROMPTPAY || '').replace(/\D/g, ''),
    accountName: env.BILLING_ACCOUNT_NAME || '',
  },
  omise: {
    secretKey: env.OMISE_SECRET_KEY || '',
    publicKey: env.OMISE_PUBLIC_KEY || '',
  },
}

// Refuse to run a production server that would let anyone in or skip payment.
export function checkConfig(c = config) {
  const problems = []
  if (c.env === 'production') {
    if (c.devLogin) problems.push('DEV_LOGIN must be off in production')
    if (!['omise', 'slip'].includes(c.paymentMode)) problems.push('PAYMENT_MODE must be omise or slip in production')
    if (!/^postgres(ql)?:\/\//.test(c.databaseUrl)) problems.push(`DATABASE_URL must point at Postgres in production (${c.databaseUrl.startsWith('file:') ? 'it is empty' : 'it must start with postgresql://'})`)
    if (!c.cookieSecure) problems.push('COOKIE_SECURE must be on in production')
  }
  if (!c.devLogin && !(c.line.channelId && c.line.channelSecret)) problems.push('LINE_CHANNEL_ID and LINE_CHANNEL_SECRET are needed when DEV_LOGIN is off')
  // A missing Omise or SlipOK key does not stop the server: the site runs and checkout answers
  // payments_not_ready until the key is set.
  return problems
}
