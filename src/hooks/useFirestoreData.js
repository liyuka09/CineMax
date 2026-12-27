import { useEffect, useState } from 'react'
import { useAuth, useFirestoreStatus } from '../contexts'
import { firestore } from '../firebase'
import { generateRecurringSessions, isUpcomingSession } from '../utils/session'
import {
  subscribeAllSessions, subscribeHalls, subscribeMovies, subscribeOrders, subscribeSessionSeats, subscribeSessions, subscribeSnacks,
} from '../services/firestore'

function useLiveData(subscribe, dependencies) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const { reportError } = useFirestoreStatus()

  useEffect(() => {
    if (!firestore) {
      setLoading(false)
      reportError('Firebase не настроен. Заполните переменные VITE_FIREBASE_* в .env.')
      return undefined
    }
    setData([])
    setLoading(true)
    return subscribe((items) => {
      setData(items)
      setLoading(false)
    }, (error) => {
      reportError(error)
      setLoading(false)
    })
  // subscribe identity is defined by each hook and its dependencies.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies)

  return { data, loading }
}

function useSessionClock() {
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000)
    return () => window.clearInterval(timer)
  }, [])

  return now
}

export function useMovies() {
  const { data: movies, loading } = useLiveData(subscribeMovies, [])
  return { movies, loading }
}

export function useSnacks() {
  const { data: snacks, loading } = useLiveData(subscribeSnacks, [])
  return { snacks, loading }
}

export function useHalls() {
  const { data: halls, loading } = useLiveData(subscribeHalls, [])
  return { halls, loading }
}

export function useSessions(movieId, movie) {
  const { data, loading } = useLiveData((onNext, onError) => movieId
    ? subscribeSessions(movieId, onNext, onError)
    : () => {}, [movieId])
  const now = useSessionClock()
  const sessions = [
    ...data.filter((session) => isUpcomingSession(session, now)),
    ...generateRecurringSessions(movie, now),
  ].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
  return { sessions, loading }
}

export function useAllSessions(movies) {
  const { data: sessions, loading } = useLiveData(subscribeAllSessions, [])
  const now = useSessionClock()
  const visibleSessions = movies
    ? [
      ...sessions.filter((session) => isUpcomingSession(session, now)),
      ...movies.flatMap((movie) => generateRecurringSessions(movie, now)),
    ].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    : sessions
  return { sessions: visibleSessions, loading }
}

export function useSessionSeats(sessionId) {
  const { data: seats, loading } = useLiveData((onNext, onError) => sessionId
    ? subscribeSessionSeats(sessionId, onNext, onError)
    : () => {}, [sessionId])
  return { seats, loading }
}

export function useOrders() {
  const { user } = useAuth()
  const { data: orders, loading } = useLiveData((onNext, onError) => user
    ? subscribeOrders(onNext, onError, user.role === 'admin' ? undefined : user.uid)
    : (() => { onNext([]); return () => {} })(), [user?.uid, user?.role])
  return { orders, loading }
}
