// One small interface over two engines:
//   - real Postgres (Supabase in production) when DATABASE_URL starts with postgres://
//   - PGlite (Postgres compiled to WASM) for local dev and tests: no Docker, same SQL.
import pg from 'pg'

// Keep `date` columns as 'YYYY-MM-DD' text: a JS Date would shift the day in UTC+7.
const DATE_OID = 1082
pg.types.setTypeParser(DATE_OID, (v) => v)

export async function createDb(url = 'memory://') {
  if (/^postgres(ql)?:\/\//.test(url)) {
    // Supabase needs TLS. Its certificate chain is not in Node's default store, so the
    // connection is encrypted without pinning the CA (set DATABASE_SSL=off for a local Postgres).
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url) || process.env.DATABASE_SSL === 'off'
    const pool = new pg.Pool({ connectionString: url.replace(/[?&]sslmode=[^&]*/, ''), max: 5, ssl: local ? false : { rejectUnauthorized: false } })
    return {
      kind: 'postgres',
      query: async (text, params) => (await pool.query(text, params)).rows,
      async tx(fn) {
        const c = await pool.connect()
        try {
          await c.query('begin')
          const out = await fn({ query: async (t, p) => (await c.query(t, p)).rows })
          await c.query('commit')
          return out
        } catch (e) {
          await c.query('rollback')
          throw e
        } finally {
          c.release()
        }
      },
      exec: (sql) => pool.query(sql),
      close: () => pool.end(),
    }
  }

  const { PGlite } = await import('@electric-sql/pglite')
  const db = new PGlite(url.startsWith('file:') ? url.slice(5) : url, { parsers: { [DATE_OID]: (v) => v } })
  await db.waitReady
  return {
    kind: 'pglite',
    query: async (text, params) => (await db.query(text, params)).rows,
    tx: (fn) => db.transaction((t) => fn({ query: async (q, p) => (await t.query(q, p)).rows })),
    exec: (sql) => db.exec(sql),
    close: () => db.close(),
  }
}
