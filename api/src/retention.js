// Guests' transfer slips show bank names and partial account numbers, so they are kept
// only as long as the host needs them to check transfers (see /privacy on the site).
import { SLIP_KEEP_DAYS } from '../../shared/rules.js'

// Erases slip images past their time. The name, wish and amount stay in the guest book.
// Counted from the event date or the day the envelope arrived, whichever is later, so an
// event entered with an old date never loses a slip that has only just come in.
export async function purgeOldSlips(db, days = SLIP_KEEP_DAYS) {
  const rows = await db.query(
    `update gifts g set slip = null, slip_type = null
     from events e
     where e.slug = g.event_slug and g.slip is not null
       and greatest(e.date, (g.created_at at time zone 'Asia/Bangkok')::date) + $1::int < (now() at time zone 'Asia/Bangkok')::date
     returning g.id`,
    [days],
  )
  return rows.length
}

// Runs now and then once a day. A failed run is logged and tried again the next day.
export function startSlipPurge(db, { log = console, everyMs = 24 * 60 * 60e3 } = {}) {
  const run = async () => {
    try {
      const n = await purgeOldSlips(db)
      if (n) log.log(`[api] erased ${n} guest slips past ${SLIP_KEEP_DAYS} days`)
    } catch (err) {
      log.error('[api] slip purge failed:', err?.message || err)
    }
  }
  run()
  const timer = setInterval(run, everyMs)
  timer.unref()
  return () => clearInterval(timer)
}
