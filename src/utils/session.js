const SCHEDULE_ANCHOR_DATE = '2026-12-27'
const BISHKEK_OFFSET_MS = 6 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

export const isUpcomingSession = (session, now = Date.now()) => {
  if (!session?.date || !session?.time) return false
  const startTime = Date.parse(`${session.date}T${session.time}:00+06:00`)
  return Number.isFinite(startTime) && startTime > now
}

function dateInBishkek(timestamp) {
  return new Date(timestamp + BISHKEK_OFFSET_MS).toISOString().slice(0, 10)
}

function nextRecurringDate(intervalDays, time, now) {
  const anchor = Date.parse(`${SCHEDULE_ANCHOR_DATE}T00:00:00+06:00`)
  const firstDate = dateInBishkek(anchor + intervalDays * DAY_MS)
  const firstShowtime = Date.parse(`${firstDate}T${time}:00+06:00`)
  const interval = intervalDays * DAY_MS
  const occurrencesPassed = Math.max(0, Math.floor((now - firstShowtime) / interval) + 1)
  return dateInBishkek(firstShowtime + occurrencesPassed * interval)
}

export function generateRecurringSessions(movie, now = Date.now()) {
  if (!movie?.id) return []

  return [
    { intervalDays: 3, time: '14:00' },
    { intervalDays: 7, time: '19:00' },
  ].map(({ intervalDays, time }) => {
    const date = nextRecurringDate(intervalDays, time, now)
    return {
      id: `recurring-${movie.id}-${intervalDays}-${date}`,
      movieId: movie.id,
      date,
      time,
      hall: 'Зал 03',
      price: movie.price ?? 0,
      recurring: true,
      intervalDays,
    }
  })
}
