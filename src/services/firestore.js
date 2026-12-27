import {
  collection, deleteDoc, doc, onSnapshot, query, setDoc, Timestamp, where,
} from 'firebase/firestore'
import { firestore } from '../firebase'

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
  const ref = id ? doc(db, 'sessions', id) : doc(collection(db, 'sessions'))
  await setDoc(ref, { ...session, updatedAt: Timestamp.now() }, { merge: Boolean(id) })
  return ref.id
}

export async function removeSession(id) {
  await deleteDoc(doc(requireFirestore(), 'sessions', id))
}
