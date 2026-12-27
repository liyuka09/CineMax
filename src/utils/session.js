const BISHKEK_OFFSET_MS = 6 * 60 * 60 * 1000
const MINUTE_MS = 60 * 1000

export function getSessionStartTime(session) {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(session?.date || '')
  const timeMatch = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(session?.time || '')
  if (!dateMatch || !timeMatch) return null

  const year = Number(dateMatch[1])
  const month = Number(dateMatch[2])
  const day = Number(dateMatch[3])
  const hours = Number(timeMatch[1])
  const minutes = Number(timeMatch[2])
  const calendarDate = new Date(Date.UTC(year, month - 1, day))
  if (calendarDate.getUTCFullYear() !== year
    || calendarDate.getUTCMonth() !== month - 1
    || calendarDate.getUTCDate() !== day) return null

  return Date.UTC(year, month - 1, day, hours, minutes) - BISHKEK_OFFSET_MS
}

export const isUpcomingSession = (session, now = Date.now()) => {
  const startTime = getSessionStartTime(session)
  return startTime !== null && startTime > now
}

export function getBishkekDate(now = Date.now()) {
  return new Date(now + BISHKEK_OFFSET_MS).toISOString().slice(0, 10)
}

export function getNextShowtime(now = Date.now()) {
  const roundedTime = Math.ceil(
    (now + 60 * MINUTE_MS + BISHKEK_OFFSET_MS) / (15 * MINUTE_MS),
  ) * 15 * MINUTE_MS
  const localTime = new Date(roundedTime).toISOString()
  return { date: localTime.slice(0, 10), time: localTime.slice(11, 16) }
}

function durationForSession(session, movies = []) {
  const movie = movies.find((item) => item.id === session.movieId)
  const duration = Number(session.duration ?? movie?.duration ?? 120)
  return Number.isFinite(duration) && duration > 0 ? duration : 120
}

function sessionsShareHall(candidate, existing) {
  const candidateHall = String(candidate.hall || '').trim().toLowerCase()
  const existingHall = String(existing.hall || '').trim().toLowerCase()
  const sameId = candidate.hallId && candidate.hallId === existing.hallId
  const sameName = candidateHall && candidateHall === existingHall
  return Boolean(sameId || sameName)
}

export function findScheduleConflict(candidate, sessions = [], movies = [], excludedSessionId) {
  const candidateStart = getSessionStartTime(candidate)
  if (candidateStart === null) return null
  const candidateEnd = candidateStart + durationForSession(candidate, movies) * MINUTE_MS

  return sessions.find((session) => {
    if (session.id === excludedSessionId || !sessionsShareHall(candidate, session)) return false

    const start = getSessionStartTime(session)
    if (start === null) return false
    const end = start + durationForSession(session, movies) * MINUTE_MS
    return candidateStart < end && candidateEnd > start
  }) || null
}
