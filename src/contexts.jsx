import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const LanguageContext = createContext(null)
const ThemeContext = createContext(null)
const FavoritesContext = createContext(null)
const CartContext = createContext(null)
const AuthContext = createContext(null)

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

export function AppProviders({ children }) {
  return (
    <PersistedState storageKey="cinemax-language" initialValue="ru" context={LanguageContext}>
      <PersistedState storageKey="cinemax-theme" initialValue="dark" context={ThemeContext}>
        <PersistedState storageKey="cinemax-favorites" initialValue={[]} context={FavoritesContext}>
          <PersistedState storageKey="cinemax-cart" initialValue={{ seats: [], snacks: [] }} context={CartContext}>
            <PersistedState storageKey="cinemax-user" initialValue={null} context={AuthContext}>
              {children}
            </PersistedState>
          </PersistedState>
        </PersistedState>
      </PersistedState>
    </PersistedState>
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

export const useFavorites = () => {
  const [favorites, setFavorites] = useContext(FavoritesContext)
  const toggleFavorite = (id) => setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  return { favorites, toggleFavorite }
}

export const useCart = () => {
  const [cart, setCart] = useContext(CartContext)
  const addSeats = (items) => setCart((current) => ({
    ...current,
    seats: [...new Map([...current.seats, ...items].map((seat) => [seat.id, seat])).values()],
  }))
  const addSnack = (snack) => setCart((current) => {
    const existing = current.snacks.find((item) => item.id === snack.id)
    return {
      ...current,
      snacks: existing
        ? current.snacks.map((item) => item.id === snack.id ? { ...item, quantity: item.quantity + 1 } : item)
        : [...current.snacks, { ...snack, quantity: 1 }],
    }
  })
  const changeSnackQuantity = (id, delta) => setCart((current) => ({
    ...current,
    snacks: current.snacks
      .map((item) => item.id === id ? { ...item, quantity: item.quantity + delta } : item)
      .filter((item) => item.quantity > 0),
  }))
  const removeSeat = (seatId) => setCart((current) => ({ ...current, seats: current.seats.filter((seat) => seat.id !== seatId) }))
  const clearCart = () => setCart({ seats: [], snacks: [] })
  const count = cart.seats.length + cart.snacks.reduce((sum, item) => sum + item.quantity, 0)
  return { cart, addSeats, addSnack, changeSnackQuantity, removeSeat, clearCart, count }
}

export const useAuth = () => {
  const [user, setUser] = useContext(AuthContext)
  const signIn = (email, role) => setUser({
    name: email.split('@')[0],
    email,
    role: role || 'user',
  })
  const signOut = () => setUser(null)
  return { user, signIn, signOut }
}
