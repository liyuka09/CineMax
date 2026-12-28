import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { GoogleAuthProvider, createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut as firebaseSignOut, updateProfile } from 'firebase/auth'
import { collection, deleteDoc, doc, onSnapshot, setDoc } from 'firebase/firestore'
import { firebaseAuth, firestore } from './firebase'

const LanguageContext = createContext(null)
const ThemeContext = createContext(null)
const FavoritesContext = createContext(null)
const CartContext = createContext(null)
const AuthContext = createContext(null)
const FirestoreStatusContext = createContext(null)

const emptyCart = { seats: [], snacks: [] }

const readStored = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) : fallback
  } catch {
    return fallback
  }
}

function PersistedState({ storageKey, initialValue, children, context }) {
  const [value, setValue] = useState(() => readStored(storageKey, initialValue))
  useEffect(() => localStorage.setItem(storageKey, JSON.stringify(value)), [storageKey, value])
  return <context.Provider value={[value, setValue]}>{children}</context.Provider>
}

function FirestoreStatusProvider({ children }) {
  const [error, setError] = useState('')
  const reportError = useCallback((reason) => {
    const message = reason instanceof Error ? reason.message : String(reason || 'Не удалось сохранить данные в Firebase.')
    setError(message)
    console.error('Firebase operation failed:', reason)
  }, [])
  const value = useMemo(() => ({ error, reportError, clearError: () => setError('') }), [error, reportError])
  return <FirestoreStatusContext.Provider value={value}>{children}</FirestoreStatusContext.Provider>
}

function FirebaseAuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const stopAdminSnapshot = useRef(() => {})
  const { reportError } = useFirestoreStatus()

  useEffect(() => {
    if (!firebaseAuth || !firestore) {
      setLoading(false)
      reportError('Firebase не настроен. Заполните переменные VITE_FIREBASE_* в .env.')
      return undefined
    }

    const stopAuth = onAuthStateChanged(firebaseAuth, (firebaseUser) => {
      stopAdminSnapshot.current()
      if (!firebaseUser) {
        setUser(null)
        setLoading(false)
        return
      }

      setLoading(true)
      const baseUser = {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Пользователь',
        role: 'user',
      }
      stopAdminSnapshot.current = onSnapshot(
        doc(firestore, 'admins', firebaseUser.uid),
        (snapshot) => {
          setUser({ ...baseUser, role: snapshot.exists() ? 'admin' : 'user' })
          setLoading(false)
        },
        (error) => {
          reportError(error)
          setUser(baseUser)
          setLoading(false)
        },
      )
    }, (error) => {
      reportError(error)
      setLoading(false)
    })

    return () => {
      stopAdminSnapshot.current()
      stopAuth()
    }
  }, [reportError])

  const signIn = useCallback(async (email, password) => {
    if (!firebaseAuth || !firestore) throw new Error('Firebase не настроен.')
    await signInWithEmailAndPassword(firebaseAuth, email, password)
  }, [])

  const signUp = useCallback(async (name, email, password) => {
    if (!firebaseAuth || !firestore) throw new Error('Firebase не настроен.')
    const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password)
    await updateProfile(credential.user, { displayName: name })
    await setDoc(doc(firestore, 'users', credential.user.uid), { name, email }, { merge: true })
    setUser({ uid: credential.user.uid, email, name, role: 'user' })
  }, [])

  const signInWithGoogle = useCallback(async () => {
    if (!firebaseAuth || !firestore) throw new Error('Firebase не настроен.')
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    const credential = await signInWithPopup(firebaseAuth, provider)
    const profile = {
      uid: credential.user.uid,
      email: credential.user.email || '',
      name: credential.user.displayName || credential.user.email?.split('@')[0] || 'Пользователь',
    }
    await setDoc(doc(firestore, 'users', credential.user.uid), { email: profile.email, name: profile.name }, { merge: true })
    setUser({ ...profile, role: 'user' })
  }, [])

  const signOut = useCallback(async () => {
    try {
      if (firebaseAuth) await firebaseSignOut(firebaseAuth)
    } catch (error) {
      reportError(error)
    }
  }, [reportError])

  const value = useMemo(() => ({ user, loading, signIn, signUp, signInWithGoogle, signOut }), [
    user, loading, signIn, signUp, signInWithGoogle, signOut,
  ])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

function LocalCartProvider({ children }) {
  const [cart, setCart] = useState(() => {
    const stored = readStored('cinemax-cart', emptyCart)
    return {
      seats: Array.isArray(stored?.seats) ? stored.seats : [],
      snacks: Array.isArray(stored?.snacks) ? stored.snacks : [],
    }
  })
  const [error, setError] = useState('')
  const loading = false

  const persist = useCallback((next) => {
    try {
      localStorage.setItem('cinemax-cart', JSON.stringify(next))
      setCart(next)
      setError('')
      return true
    } catch (storageError) {
      console.error('Cart localStorage write failed:', storageError)
      setError('Не удалось сохранить корзину в браузере.')
      return false
    }
  }, [])

  const addSeats = useCallback((items) => {
    const next = {
      ...cart,
      seats: [...new Map([...cart.seats, ...items].map((seat) => [seat.id, seat])).values()],
    }
    return persist(next)
  }, [cart, persist])
  const addSnack = useCallback((snack) => {
    const existing = cart.snacks.find((item) => item.id === snack.id)
    const next = {
      ...cart,
      snacks: existing
        ? cart.snacks.map((item) => item.id === snack.id ? { ...item, quantity: item.quantity + 1 } : item)
        : [...cart.snacks, { ...snack, quantity: 1 }],
    }
    return persist(next)
  }, [cart, persist])
  const changeSnackQuantity = useCallback((id, delta) => persist({
    ...cart,
    snacks: cart.snacks
      .map((item) => item.id === id ? { ...item, quantity: item.quantity + delta } : item)
      .filter((item) => item.quantity > 0),
  }), [cart, persist])
  const removeSeat = useCallback((seatId) => persist({
    ...cart,
    seats: cart.seats.filter((item) => item.id !== seatId),
  }), [cart, persist])
  const removeSeatsForOtherMovies = useCallback((movieId) => {
    const seats = cart.seats.filter((item) => item.movieId === movieId)
    if (seats.length === cart.seats.length) return true
    return persist({ ...cart, seats })
  }, [cart, persist])
  const clearCart = useCallback(() => persist(emptyCart), [persist])
  const count = cart.seats.length + cart.snacks.reduce((sum, item) => sum + item.quantity, 0)
  const value = useMemo(() => ({ cart, loading, error, addSeats, addSnack, changeSnackQuantity, removeSeat, removeSeatsForOtherMovies, clearCart, count }), [
    cart, loading, error, addSeats, addSnack, changeSnackQuantity, removeSeat, removeSeatsForOtherMovies, clearCart, count,
  ])
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

function FirestoreFavoritesProvider({ children }) {
  const { user } = useAuth()
  const { reportError } = useFirestoreStatus()
  const [favorites, setFavorites] = useState([])

  useEffect(() => {
    if (!user || !firestore) {
      setFavorites([])
      return undefined
    }
    setFavorites([])
    return onSnapshot(collection(firestore, 'users', user.uid, 'favorites'), (snapshot) => {
      setFavorites(snapshot.docs.map((favorite) => favorite.id))
    }, reportError)
  }, [user, reportError])

  const toggleFavorite = useCallback(async (id) => {
    if (!user || !firestore) return reportError('Войдите в аккаунт, чтобы сохранять избранное.')
    const favoriteRef = doc(firestore, 'users', user.uid, 'favorites', id)
    try {
      if (favorites.includes(id)) await deleteDoc(favoriteRef)
      else await setDoc(favoriteRef, { movieId: id, createdAt: Date.now() })
    } catch (error) {
      reportError(error)
    }
  }, [user, favorites, reportError])

  return <FavoritesContext.Provider value={{ favorites, toggleFavorite }}>{children}</FavoritesContext.Provider>
}

export function AppProviders({ children }) {
  return (
    <FirestoreStatusProvider>
      <PersistedState storageKey="cinemax-language" initialValue="ru" context={LanguageContext}>
        <PersistedState storageKey="cinemax-theme" initialValue="dark" context={ThemeContext}>
          <FirebaseAuthProvider>
            <LocalCartProvider>
              <FirestoreFavoritesProvider>{children}</FirestoreFavoritesProvider>
            </LocalCartProvider>
          </FirebaseAuthProvider>
        </PersistedState>
      </PersistedState>
    </FirestoreStatusProvider>
  )
}

export const useLanguage = () => {
  const [language, setLanguage] = useContext(LanguageContext)
  return useMemo(() => ({ language, setLanguage }), [language, setLanguage])
}

export const useTheme = () => {
  const [theme, setTheme] = useContext(ThemeContext)
  return useMemo(() => ({ theme, setTheme }), [theme, setTheme])
}

export const useFavorites = () => useContext(FavoritesContext)
export const useCart = () => useContext(CartContext)
export const useAuth = () => useContext(AuthContext)
export const useFirestoreStatus = () => useContext(FirestoreStatusContext)
