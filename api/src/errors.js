// Errors the client may see. Anything else becomes a plain 500 with no details.
export class HttpError extends Error {
  constructor(status, code, details) {
    super(code)
    this.status = status
    this.code = code
    this.details = details
  }
}

export function errorHandler(log = console) {
  // eslint-disable-next-line no-unused-vars
  return (err, req, res, next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.code, ...(err.details ? { details: err.details } : {}) })
    if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'too_large' })
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'bad_json' })
    log.error(`[api] ${req.method} ${req.path}:`, err?.message || err)
    res.status(500).json({ error: 'server_error' })
  }
}
