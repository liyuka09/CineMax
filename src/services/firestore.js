import {
  collection, deleteDoc, doc, getDocsFromServer, onSnapshot, query, serverTimestamp, setDoc, Timestamp, where,
} from 'firebase/firestore'
import { firestore } from '../firebase'
import { findScheduleConflict, getSessionStartTime } from '../utils/session'
import { titleFor } from '../utils/movie'

function requireFirestore() {
  if (!firestore) throw new Error('Firebase не настроен. Заполните переменные VITE_FIREBASE_* в .env.')
  return firestore
}

export function subscribeMovies(onNext, onError) {
  return onSnapshot(collection(requireFirestore(), 'movies'), (snapshot) => {
    onNext(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })))
  }, onError)
}

export function subscribeSnacks(onNext, onError) {
  return onSnapshot(collection(requireFirestore(), 'snacks'), (snapshot) => {
    onNext(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })))
  }, onError)
}

export function subscribeHalls(onNext, onError) {
  return onSnapshot(collection(requireFirestore(), 'halls'), (snapshot) => {
    onNext(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })))
  }, onError)
}

export function subscribeSessions(movieId, onNext, onError) {
  const sessions = query(collection(requireFirestore(), 'sessions'), where('movieId', '==', movieId))
  return onSnapshot(sessions, (snapshot) => {
    onNext(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })).sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)))
  }, onError)
}

export function subscribeAllSessions(onNext, onError) {
  return onSnapshot(collection(requireFirestore(), 'sessions'), (snapshot) => {
    onNext(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })).sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)))
  }, onError)
}

export function subscribeSessionSeats(sessionId, onNext, onError) {
  return onSnapshot(collection(requireFirestore(), 'sessions', sessionId, 'seats'), (snapshot) => {
    onNext(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })))
  }, onError)
}

export function subscribeOrders(onNext, onError, uid) {
  const orders = uid
    ? query(collection(requireFirestore(), 'orders'), where('uid', '==', uid))
    : collection(requireFirestore(), 'orders')
  return onSnapshot(orders, (snapshot) => {
    onNext(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })).sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)))
  }, onError)
}

export async function saveOrder(order) {
  const orderRef = doc(requireFirestore(), 'orders', order.orderId)
  await setDoc(orderRef, { ...order, createdAt: serverTimestamp() })
  return orderRef.id
}

export async function saveMovie(movie, id) {
  const db = requireFirestore()
  const ref = id ? doc(db, 'movies', id) : doc(collection(db, 'movies'))
  await setDoc(ref, { ...movie, updatedAt: Timestamp.now() }, { merge: Boolean(id) })
  return ref.id
}

export async function removeMovie(id) {
  await deleteDoc(doc(requireFirestore(), 'movies', id))
}

export async function saveSnack(snack, id) {
  const db = requireFirestore()
  const ref = id ? doc(db, 'snacks', id) : doc(collection(db, 'snacks'))
  await setDoc(ref, { ...snack, updatedAt: Timestamp.now() }, { merge: Boolean(id) })
  return ref.id
}

export async function removeSnack(id) {
  await deleteDoc(doc(requireFirestore(), 'snacks', id))
}

export async function saveHall(hall, id) {
  const db = requireFirestore()
  const ref = id ? doc(db, 'halls', id) : doc(collection(db, 'halls'))
  await setDoc(ref, { ...hall, updatedAt: Timestamp.now() }, { merge: Boolean(id) })
  return ref.id
}

export async function removeHall(id) {
  await deleteDoc(doc(requireFirestore(), 'halls', id))
}

export async function saveSession(session, id) {
  const db = requireFirestore()
  const [sessionsSnapshot, moviesSnapshot, hallsSnapshot] = await Promise.all([
    getDocsFromServer(collection(db, 'sessions')),
    getDocsFromServer(collection(db, 'movies')),
    getDocsFromServer(collection(db, 'halls')),
  ])
  const sessions = sessionsSnapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
  const movies = moviesSnapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
  const halls = hallsSnapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
  const movie = movies.find((item) => item.id === session.movieId)
  const hall = halls.find((item) => item.id === session.hallId)

  if (!movie) throw new Error('Выбранный фильм больше недоступен. Обновите страницу и выберите фильм снова.')
  if (!hall) throw new Error('Выбранный зал больше недоступен. Обновите страницу и выберите зал снова.')
  const startTime = getSessionStartTime(session)
  if (startTime === null) throw new Error('Укажите корректные дату и время сеанса.')
  if (startTime <= Date.now()) throw new Error('Нельзя создать сеанс в прошлом.')

  const duration = Number(movie.duration ?? 120)
  if (!Number.isFinite(duration) || duration <= 0) throw new Error('У выбранного фильма не указана корректная длительность.')
  const price = Number(session.price)
  if (!Number.isFinite(price) || price < 0) throw new Error('Укажите корректную цену билета.')

  const scheduledSession = {
    ...session,
    movieId: movie.id,
    hallId: hall.id,
    hall: hall.name,
    duration,
    price,
  }
  const conflict = findScheduleConflict(scheduledSession, sessions, movies, id)
  if (conflict) {
    const conflictingMovie = movies.find((item) => item.id === conflict.movieId)
    const conflictingTitle = titleFor(conflictingMovie, 'ru') || 'другой фильм'
    throw new Error(`В зале «${hall.name}» уже запланирован показ «${conflictingTitle}» (${conflict.date} в ${conflict.time}). Выберите другое время или зал.`)
  }

  const ref = id ? doc(db, 'sessions', id) : doc(collection(db, 'sessions'))
  await setDoc(ref, { ...scheduledSession, updatedAt: Timestamp.now() }, { merge: Boolean(id) })
  return ref.id
}

export async function removeSession(id) {
  await deleteDoc(doc(requireFirestore(), 'sessions', id))
}
