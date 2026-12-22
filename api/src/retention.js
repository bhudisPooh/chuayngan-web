// Guests' data is kept only for the periods promised in /privacy on the site. Transfer slips
// show bank names and partial account numbers, so they go first; the guest book goes later.
import { BOOK_KEEP_YEARS, SLIP_KEEP_DAYS } from '../../shared/rules.js'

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

// Erases guest-book entries (names, wishes, amounts, paper envelopes too) past their time,
// counted per envelope the same way as slips. The event and its payment records stay.
export async function purgeOldGifts(db, years = BOOK_KEEP_YEARS) {
  const rows = await db.query(
    `delete from gifts g using events e
     where e.slug = g.event_slug
       and greatest(e.date, (g.created_at at time zone 'Asia/Bangkok')::date) < (now() at time zone 'Asia/Bangkok')::date - make_interval(years => $1::int)
     returning g.id`,
    [years],
  )
  return rows.length
}

// Runs now and then once a day. A failed purge is logged, does not stop the other one,
// and is tried again the next day.
export function startRetention(db, { log = console, everyMs = 24 * 60 * 60e3 } = {}) {
  const attempt = async (purge, what) => {
    try {
      const n = await purge(db)
      if (n) log.log(`[api] erased ${n} ${what}`)
    } catch (err) {
      log.error(`[api] erasing ${what} failed:`, err?.message || err)
    }
  }
  const run = async () => {
    await attempt(purgeOldGifts, `guest-book entries past ${BOOK_KEEP_YEARS} year`)
    await attempt(purgeOldSlips, `guest slips past ${SLIP_KEEP_DAYS} days`)
  }
  run()
  const timer = setInterval(run, everyMs)
  timer.unref()
  return () => clearInterval(timer)
}
