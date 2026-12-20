// Applies src/db/migrations/*.sql in name order, each once, each in its own transaction.
import { readdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createDb } from './index.js'
import { config } from '../config.js'

const dir = fileURLToPath(new URL('./migrations/', import.meta.url))

export async function migrate(db) {
  await db.exec('create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())')
  const done = new Set((await db.query('select name from schema_migrations')).map((r) => r.name))
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()
  const applied = []
  for (const f of files) {
    if (done.has(f)) continue
    const sql = await readFile(dir + f, 'utf8')
    await db.tx(async (t) => {
      for (const stmt of sql.split(/;\s*(?:\r?\n|$)/).map((s) => s.trim()).filter(Boolean)) await t.query(stmt)
      await t.query('insert into schema_migrations (name) values ($1)', [f])
    })
    applied.push(f)
  }
  return applied
}

// `npm run migrate`
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const db = await createDb(config.databaseUrl)
  const applied = await migrate(db)
  console.log(applied.length ? `applied: ${applied.join(', ')}` : 'up to date')
  await db.close()
}
