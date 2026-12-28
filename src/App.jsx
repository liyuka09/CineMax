import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { httpsCallable } from 'firebase/functions'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowDownWideNarrow, ArrowLeft, ArrowRight, Check, ChevronDown, Clapperboard,
  Clock3, Film, Heart, Languages, LogOut, Menu, MessageCircle, Moon, Search,
  ShoppingCart, SlidersHorizontal, Sparkles, Star, Sun, Ticket, UserRound, X,
} from 'lucide-react'
import { descriptionFor, genreLabel, genresForMovie, movieMatchesGenre, normalizeGenres, titleFor } from './utils/movie'
import { useAuth, useCart, useFavorites, useFirestoreStatus, useLanguage, useTheme } from './contexts'
import AppRouter from './router'
import HomePage from './pages/HomePage'
import SessionsPage from './pages/SessionsPage'
import AdminDashboard from './pages/AdminDashboard'
import PasswordInput from './components/ui/PasswordInput'
import { useAllSessions, useMovies, useOrders, useSessionSeats, useSessions, useSnacks } from './hooks/useFirestoreData'
import { saveOrder } from './services/firestore'
import { getSnackEmoji } from './utils/snack'
import { getBishkekDate, isUpcomingSession } from './utils/session'
import { firebaseFunctions } from './firebase'

const words = {
  ru: {
    lineup: 'Афиша', sessions: 'Сеансы', admin: 'Админ', favorites: 'Избранное',
    chooseSeats: 'Выберите места', screen: 'ЭКРАН', selected: 'Выбрано',
    available: 'Свободно', occupied: 'Занято', add: 'Добавить в корзину',
    cart: 'Ваш заказ', emptyCart: 'Пока нет билетов', snacks: 'Добавьте к заказу',
    total: 'Итого', checkout: 'Оформить заказ', today: 'Сегодня', sessionDate: 'Дата сеанса', upcomingSessions: 'Ближайшие сеансы', enterName: 'Введите имя', hall: 'Зал IMAX · 3',
    ageLabel: 'Возраст', allAges: 'Любой возраст',
    details: 'О фильме', duration: 'мин', rating: 'Рейтинг', movies: 'Фильмы',
    search: 'Поиск фильмов...', all: 'Все жанры', sort: 'Сначала популярные',
    noResults: 'По запросу', noResultsEnd: 'фильмов нет', reset: 'Сбросить фильтры',
    catalogTitle: 'Фильмы', catalogSub: 'Истории, которые хочется увидеть на большом экране.',
    back: 'Назад к афише', book: 'Выбрать сеанс', login: 'Войти', register: 'Создать аккаунт',
    email: 'Электронная почта', password: 'Пароль', name: 'Ваше имя', phone: 'Телефон',
    pay: 'Отправить заказ', success: 'Заказ отправлен', successSub: 'Запрос отправлен администратору. Места подтвердят отдельно; оплата не списывалась.',
    sent: 'ОТПРАВЛЕНО', orderNumber: 'НОМЕР ЗАКАЗА', sending: 'Отправка…', seatsNotReserved: 'Выбранные места не блокируются до подтверждения заказа.',
    noSessions: 'На ближайшее время сеансов нет. Пожалуйста, загляните позже.',
    expiredSeats: 'В корзине есть места с прошедшим или неизвестным сеансом. Удалите их и выберите новое время.',
    profile: 'Мой профиль', signOut: 'Выйти', favoritesTitle: 'Избранное',
    emptyFavorites: 'Сохранённые фильмы появятся здесь.', browse: 'Посмотреть афишу',
    adminTitle: 'Панель администратора', sales: 'Продажи за неделю', sold: 'Билетов продано',
    activeMovies: 'Фильмов в афише', orders: 'Заказы', continue: 'Продолжить выбор',
    remove: 'Убрать', minus: 'Уменьшить', plus: 'Увеличить', selectSeat: 'Выберите место на схеме',
    promo: 'Хороший вечер начинается здесь', now: 'Сейчас в прокате', passwordHint: 'Минимум 8 символов',
    passLength: 'Не менее 8 символов', passNumber: 'Одна цифра', passUpper: 'Заглавная буква',
    orderContact: 'Контактные данные', telegramOrder: 'Заказ через Telegram', paymentNotice: 'Заказ отправится администратору в Telegram. Оплата не списывается.',
  },
  kg: {
    lineup: 'Афиша', sessions: 'Сеанстар', admin: 'Админ', favorites: 'Тандалмалар',
    chooseSeats: 'Орун тандаңыз', screen: 'ЭКРАН', selected: 'Тандалды',
    available: 'Бош', occupied: 'Бош эмес', add: 'Себетке кошуу',
    cart: 'Буйрутмаңыз', emptyCart: 'Азырынча билет жок', snacks: 'Буйрутмага кошуңуз',
    total: 'Жалпы', checkout: 'Буйрутманы бүтүрүү', today: 'Бүгүн', sessionDate: 'Сеанс күнү', upcomingSessions: 'Жакынкы сеанстар', enterName: 'Атыңызды киргизиңиз', hall: 'IMAX зал · 3',
    ageLabel: 'Жаш чеги', allAges: 'Бардык курак',
    details: 'Фильм жөнүндө', duration: 'мүн', rating: 'Рейтинг', movies: 'Фильмдер',
    search: 'Фильм издөө...', all: 'Бардык жанрлар', sort: 'Популярдуулугу боюнча',
    noResults: 'Сурам боюнча', noResultsEnd: 'фильм табылган жок', reset: 'Чыпкаларды тазалоо',
    catalogTitle: 'Фильмдер', catalogSub: 'Чоң экрандан көрүүгө татыктуу окуялар.',
    back: 'Афишага кайтуу', book: 'Сеансты тандоо', login: 'Кирүү', register: 'Аккаунт түзүү',
    email: 'Электрондук почта', password: 'Сыр сөз', name: 'Атыңыз', phone: 'Телефон',
    pay: 'Буйрутманы жөнөтүү', success: 'Буйрутма жөнөтүлдү', successSub: 'Буйрутма администраторго жөнөтүлдү. Орундар өзүнчө ырасталат; төлөм алынган жок.',
    sent: 'ЖӨНӨТҮЛДҮ', orderNumber: 'БУЙРУТМА НӨМӨРҮ', sending: 'Жөнөтүлүүдө…', seatsNotReserved: 'Буйрутма ырасталганга чейин орундар бекитилбейт.',
    noSessions: 'Жакынкы убакытка сеанстар жок. Кийинчерээк кайра караңыз.',
    expiredSeats: 'Себетте өтүп кеткен же убактысы белгисиз сеанстын орундары бар. Аларды өчүрүп, башка убакытты тандаңыз.',
    profile: 'Менин профилим', signOut: 'Чыгуу', favoritesTitle: 'Тандалмалар',
    emptyFavorites: 'Сакталган фильмдер бул жерде пайда болот.', browse: 'Афишаны көрүү',
    adminTitle: 'Администратор панели', sales: 'Аптадагы сатуулар', sold: 'Сатылган билеттер',
    activeMovies: 'Афишадагы фильмдер', orders: 'Буйрутмалар', continue: 'Тандоону улантуу',
    remove: 'Өчүрүү', minus: 'Азайтуу', plus: 'Көбөйтүү', selectSeat: 'Схемадан орун тандаңыз',
    promo: 'Жакшы кеч ушул жерден башталат', now: 'Азыр көрсөтүлүүдө', passwordHint: 'Кеминде 8 белги',
    passLength: 'Кеминде 8 белги', passNumber: 'Бир сан', passUpper: 'Баш тамга',
    orderContact: 'Байланыш маалыматы', telegramOrder: 'Telegram аркылуу буйрутма', paymentNotice: 'Буйрутма администраторго Telegram аркылуу жөнөтүлөт. Акча алынбайт.',
  },
  en: {
    lineup: 'Movies', sessions: 'Sessions', admin: 'Admin', favorites: 'Favorites',
    chooseSeats: 'Choose your seats', screen: 'SCREEN', selected: 'Selected',
    available: 'Available', occupied: 'Occupied', add: 'Add to cart',
    cart: 'Your order', emptyCart: 'No tickets yet', snacks: 'Make it a movie night',
    total: 'Total', checkout: 'Checkout', today: 'Today', sessionDate: 'Show date', upcomingSessions: 'Upcoming sessions', enterName: 'Enter your name', hall: 'IMAX Hall · 3',
    ageLabel: 'Age rating', allAges: 'Any age',
    details: 'About the movie', duration: 'min', rating: 'Rating', movies: 'Movies',
    search: 'Search movies...', all: 'All genres', sort: 'Most popular',
    noResults: 'No movies for', noResultsEnd: 'were found', reset: 'Reset filters',
    catalogTitle: 'Movies', catalogSub: 'Stories worth seeing on the big screen.',
    back: 'Back to movies', book: 'Choose a session', login: 'Sign in', register: 'Create account',
    email: 'Email address', password: 'Password', name: 'Your name', phone: 'Phone',
    pay: 'Send order', success: 'Order sent', successSub: 'Your request was sent to the administrator. Seats are confirmed separately; no payment was taken.',
    sent: 'SENT', orderNumber: 'ORDER NUMBER', sending: 'Sending…', seatsNotReserved: 'Selected seats are not held until the order is confirmed.',
    noSessions: 'No upcoming showtimes. Please check back later.',
    expiredSeats: 'Your cart contains seats for a past or unknown showtime. Remove them and choose a new time.',
    profile: 'My profile', signOut: 'Sign out', favoritesTitle: 'Your favorites',
    emptyFavorites: 'Movies you save will show up here.', browse: 'Browse movies',
    adminTitle: 'Admin dashboard', sales: 'Weekly sales', sold: 'Tickets sold',
    activeMovies: 'Movies showing', orders: 'Orders', continue: 'Continue browsing',
    remove: 'Remove', minus: 'Decrease', plus: 'Increase', selectSeat: 'Select a seat on the map',
    promo: 'Your next great night starts here', now: 'Now showing', passwordHint: 'At least 8 characters',
    passLength: 'At least 8 characters', passNumber: 'One number', passUpper: 'One uppercase letter',
    orderContact: 'Contact details', telegramOrder: 'Order via Telegram', paymentNotice: 'Your order will be sent to the administrator on Telegram. No payment is charged.',
  },
}

const useCopy = () => {
  const { language } = useLanguage()
  return words[language] || words.ru
}

function Header() {
  const t = useCopy()
  const { language, setLanguage } = useLanguage()
  const { theme, setTheme } = useTheme()
  const { count } = useCart()
  const { user, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const toggleTheme = (event) => {
    const next = theme === 'dark' ? 'light' : 'dark'
    const root = document.documentElement
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const applyTheme = () => {
      // Apply synchronously so the view transition captures the final state
      flushSync(() => setTheme(next))
      root.dataset.theme = next
    }
    if (typeof document.startViewTransition !== 'function' || reduced) {
      applyTheme()
      return
    }
    const rect = event.currentTarget.getBoundingClientRect()
    root.style.setProperty('--reveal-x', `${rect.left + rect.width / 2}px`)
    root.style.setProperty('--reveal-y', `${rect.top + rect.height / 2}px`)
    root.classList.add('theme-switching')
    const transition = document.startViewTransition(applyTheme)
    transition.finished.finally(() => root.classList.remove('theme-switching'))
  }
  useEffectTheme(theme)
  return (
    <header className="topbar">
      <Link to="/" className="brand" aria-label="CineMax home"><span className="brand-mark"><Clapperboard size={18} /></span><span>Cine<span>Max</span></span></Link>
      <nav id="main-navigation" className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation" data-testid="mobile-menu">
        <Link to="/movies" onClick={() => setMenuOpen(false)}>{t.lineup}</Link>
        <Link to="/sessions" onClick={() => setMenuOpen(false)}>{t.sessions}</Link>
        {user?.role === 'admin' && <Link to="/admin" onClick={() => setMenuOpen(false)}>{t.admin}</Link>}
        <Link to="/favorites" onClick={() => setMenuOpen(false)}>{t.favorites}</Link>
      </nav>
      <div className="top-actions">
        <label className="language-select" aria-label="Language">
          <Languages size={14} />
          <select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Language" data-testid="lang-switch">
            <option value="kg">KG</option><option value="ru">RU</option><option value="en">EN</option>
          </select>
        </label>
        <button className="icon-button theme-button" onClick={toggleTheme} aria-label="Toggle color theme" data-testid="theme-toggle">
          {theme === 'dark' ? <Moon size={17} /> : <Sun size={17} />}
        </button>
        <Link to="/cart" className="icon-button cart-link" aria-label={`${t.cart} (${count})`}>
          <ShoppingCart size={18} /><span className="cart-count" data-testid="cart-count">{count}</span>
        </Link>
        {user ? <Link to="/profile" className="avatar-link" aria-label={t.profile}>{user.name.slice(0, 1).toUpperCase()}</Link> : <Link to="/login" className="icon-button account-link" aria-label={t.login}><UserRound size={17} /></Link>}
        <button className="icon-button burger-button" onClick={() => setMenuOpen((open) => !open)} aria-label="Toggle menu" aria-expanded={menuOpen} aria-controls="main-navigation" data-testid="burger">{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
    </header>
  )
}

function useEffectTheme(theme) {
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
}

function FavoriteButton({ movieId }) {
  const { favorites, toggleFavorite } = useFavorites()
  const { user } = useAuth()
  const navigate = useNavigate()
  const isFavorite = favorites.includes(movieId)
  return <button className={`favorite-button ${isFavorite ? 'is-favorite' : ''}`} aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'} onClick={() => user ? toggleFavorite(movieId) : navigate('/login')} data-testid="favorite-toggle"><Heart size={17} fill={isFavorite ? 'currentColor' : 'none'} /></button>
}

function BookingPage() {
  const t = useCopy()
  const { language } = useLanguage()
  const { movieId } = useParams()
  const [searchParams] = useSearchParams()
  const { movies, loading: moviesLoading } = useMovies()
  const movie = movies.find((item) => item.id === movieId)
  const { sessions, loading: sessionsLoading } = useSessions(movieId)
  const [selectedSessionId, setSelectedSessionId] = useState(() => searchParams.get('session') || '')
  const session = sessions.find((item) => item.id === selectedSessionId) || sessions[0]
  const { seats: sessionSeats } = useSessionSeats(session?.id)
  const { snacks } = useSnacks()
  const [selected, setSelected] = useState([])
  const { cart, addSeats, addSnack, count, loading: cartLoading, removeSeatsForOtherMovies } = useCart()
  const [bookingError, setBookingError] = useState('')
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000)
    return () => window.clearInterval(timer)
  }, [])
  const occupied = new Set(sessionSeats.filter((seat) => seat.status === 'booked' ||
    (seat.status === 'reserved' && seat.expiresAt?.toMillis?.() > now)).map((seat) => seat.id))
  const existingSeats = cart.seats.filter((seat) => seat.sessionId === session?.id)
  const seatPrice = session?.price ?? movie?.price ?? 0
  const orderTotal = existingSeats.reduce((sum, item) => sum + item.price, 0) +
    cart.snacks.reduce((sum, item) => sum + item.price * item.quantity, 0)
  useEffect(() => setSelectedSessionId(searchParams.get('session') || ''), [movieId, searchParams])
  useEffect(() => setSelected([]), [movieId, session?.id])
  useEffect(() => {
    if (!movie?.id) return
    const updated = removeSeatsForOtherMovies(movie.id)
    setBookingError(updated ? '' : 'Не удалось обновить корзину. Предыдущие билеты сохранены.')
  }, [movie?.id, removeSeatsForOtherMovies])
  if (moviesLoading) return <main className="page-shell"><p>Загружаем афишу из Firebase…</p></main>
  if (!movie) return <NotFoundPage />
  const toggleSeat = (seat) => {
    if (!session || occupied.has(seat) || existingSeats.some((item) => item.seat === seat)) return
    setSelected((current) => current.includes(seat) ? current.filter((item) => item !== seat) : [...current, seat])
  }
  const handleAddSeats = () => {
    if (!session) return
    const availableSeats = selected.filter((seat) =>
      !occupied.has(seat) && !existingSeats.some((item) => item.seat === seat))
    if (availableSeats.length !== selected.length) {
      setBookingError('Некоторые места уже заняты или добавлены в корзину. Выберите другие.')
      setSelected(availableSeats)
      return
    }
    const items = availableSeats.map((seat) => ({
      id: `${session.id}-${seat}`,
      sessionId: session.id,
      movieId: movie.id,
      movieTitle: titleFor(movie, language),
      moviePoster: movie.poster,
      genre: genresForMovie(movie),
      date: session.date,
      seat,
      time: session.time,
      hall: session.hall,
      price: seatPrice,
    }))
    const saved = addSeats(items)
    if (!saved) {
      setBookingError('Не удалось сохранить корзину в localStorage.')
      return
    }
    setSelected([])
    setBookingError('')
  }
  const displayDate = session?.date ? new Date(`${session.date}T12:00:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) : ''
  const dateCaption = session?.date === getBishkekDate(now) ? t.today : t.sessionDate
  const sessionLocale = language === 'kg' ? 'ky-KG' : language === 'en' ? 'en-US' : 'ru-RU'
  return (
    <main className="booking-page page-shell" id="booking">
      <div className="booking-heading">
        <div><p className="eyebrow"><span className="live-dot" />{t.now}</p><h1>{titleFor(movie, language)}</h1></div>
        <Link to="/movies" className="text-link">{t.lineup}<ArrowRight size={15} /></Link>
      </div>
      <div className="booking-layout">
        <aside className="movie-panel panel">
          <div className="poster-wrap">
            <img className="movie-poster" src={movie.poster} alt={titleFor(movie, language)} />
            <div className="poster-overlay" />
            <span className="poster-age">{movie.age}</span>
            <FavoriteButton movieId={movie.id} />
          </div>
          <div className="movie-meta"><span><Star size={14} fill="currentColor" /> {movie.rating}</span><span><Clock3 size={14} /> {movie.duration} {t.duration}</span></div>
          <h2>{titleFor(movie, language)}</h2>
          <p className="genre-line">{genresForMovie(movie).map((genre) => genreLabel(genre, language)).join(' · ')}</p>
          <div className="divider" />
          <p className="panel-caption">{t.chooseSeats}</p>
          <div className="session-date"><span className="date-tile"><b>{displayDate ? displayDate.split(' ')[0] : '—'}</b><small>{displayDate ? displayDate.split(' ')[1]?.slice(0, 3).toUpperCase() : '—'}</small></span><span>{dateCaption}<small>{displayDate || 'Нет сеансов'} · Бишкек</small></span></div>
          <div className="time-list">{sessions.map((item) => <button key={item.id} className={session?.id === item.id ? 'time-chip active' : 'time-chip'} onClick={() => setSelectedSessionId(item.id)}>{item.time}<small>{new Date(`${item.date}T12:00:00`).toLocaleDateString(sessionLocale, { day: 'numeric', month: 'short' })}</small></button>)}</div>
          {!sessionsLoading && !sessions.length && <p className="cart-empty-line">{t.noSessions}</p>}
          <div className="hall-info"><Ticket size={14} /><span>{session?.hall || t.hall}</span><span className="hall-price">{seatPrice} сом</span></div>
        </aside>

        <section className="seat-panel panel" aria-label="Seat selection">
          <div className="seat-panel-head"><div><span className="section-kicker">ЗАЛ 03</span><h2>{t.chooseSeats}</h2></div><span className="seat-capacity">8 рядов · 10 мест</span></div>
          <div className="screen-wrap"><div className="cinema-screen">{t.screen}</div><span className="screen-glow" /></div>
          <div className="seat-map">
            {Array.from({ length: 8 }, (_, row) => (
              <div className="seat-row" key={row}>
                <span className="row-label">{String(row + 1).padStart(2, '0')}</span>
                <div className="seat-group">
                  {Array.from({ length: 10 }, (_, column) => {
                    const seat = `${row + 1}-${column + 1}`
                    const isOccupied = occupied.has(seat) || existingSeats.some((item) => item.seat === seat)
                    const isSelected = selected.includes(seat)
                    return <button key={seat} className={`seat ${isOccupied ? 'seat-occupied' : isSelected ? 'seat-selected' : 'seat-free'}`} disabled={!session || isOccupied} onClick={() => toggleSeat(seat)} aria-label={`Row ${row + 1}, seat ${column + 1}${isOccupied ? ', occupied' : isSelected ? ', selected' : session ? ', available' : ', unavailable'}`} title={`${row + 1} ряд · ${column + 1} место`} />
                  })}
                </div>
                <span className="row-label">{String(row + 1).padStart(2, '0')}</span>
              </div>
            ))}
          </div>
          <div className="seat-legend">
            <span><i className="legend-seat free" />{t.available}</span><span><i className="legend-seat chosen" />{t.selected}</span><span><i className="legend-seat taken" />{t.occupied}</span>
          </div>
          <div className="seat-footer"><p>{bookingError || (selected.length ? <><b>{selected.length}</b> {t.selected.toLowerCase()} · {selected.join(', ')}</> : t.selectSeat)}</p><button className="button button-primary" disabled={!selected.length || !session || cartLoading} onClick={handleAddSeats} data-testid="cart-add">{t.add}<ArrowRight size={16} /></button></div>
        </section>

        <aside className="order-panel">
          <section className="panel order-card">
            <div className="panel-title-row"><h2>{t.cart}</h2><span className="muted-count">{count}</span></div>
            {existingSeats.length || cart.snacks.length ? <div className="order-items">
              {existingSeats.map((item) => <div className="order-item" key={item.id}><img src={movie.poster} alt="" /><div><b>{item.movieTitle}</b><span>{item.time} · {item.hall}</span><small>{item.seat.replace('-', ' ряд · ')} место</small></div><strong>{item.price}<small>сом</small></strong></div>)}
              {cart.snacks.map((item) => <div className="order-item order-snack-item" key={`snack-${item.id}`}><span className="order-snack-emoji" aria-hidden="true">{getSnackEmoji(item)}</span><div><b>{item.name}</b><span>{item.quantity} × {item.price} сом</span></div><strong>{(item.price * item.quantity).toLocaleString('ru-RU')}<small>сом</small></strong></div>)}
            </div> : <div className="mini-empty"><Ticket size={20} /><span>{t.emptyCart}</span><small>Выберите места или добавьте снеки</small></div>}
            <div className="divider" />
            <div className="total-line"><span>{t.total}</span><strong data-testid="cart-total">{orderTotal.toLocaleString('ru-RU')} <small>сом</small></strong></div>
            <Link to="/cart" className={`button button-primary order-checkout ${!count ? 'button-muted' : ''}`}>{t.checkout}<ArrowRight size={16} /></Link>
          </section>
          <section className="panel snacks-card">
            <div className="snack-heading"><div><span className="section-kicker">CINEMAX BAR</span><h2>{t.snacks}</h2></div><span className="snack-sparkle"><Sparkles size={16} /></span></div>
            <div className="snack-list">{snacks.map((snack) => <div className="snack-row" key={snack.id}><span className="snack-emoji" aria-hidden="true">{getSnackEmoji(snack)}</span><span className="snack-name"><b>{snack.name}</b><small>{snack.detail}</small></span><button className="snack-add" disabled={cartLoading} onClick={() => { if (!addSnack({ ...snack, emoji: getSnackEmoji(snack) })) setBookingError('Не удалось сохранить корзину в localStorage.') }} aria-label={`Добавить ${snack.name} в корзину`}>+<span>{snack.price}</span></button></div>)}</div>
          </section>
          <div className="secure-note"><span className="secure-icon"><Check size={12} /></span>{t.seatsNotReserved}</div>
        </aside>
      </div>
    </main>
  )
}

function MovieCard({ movie }) {
  const t = useCopy()
  const { language } = useLanguage()
  return <article className="movie-card" data-testid="product-card">
    <Link to={`/movies/${movie.id}`} className="movie-card-image"><img src={movie.poster} alt={titleFor(movie, language)} loading="lazy" /><span className="movie-age">{movie.age}</span><span className="movie-rating" data-testid="rating"><Star size={13} fill="currentColor" />{movie.rating}</span></Link>
    <FavoriteButton movieId={movie.id} />
    <div className="movie-card-body"><p>{genresForMovie(movie).slice(0, 2).map((genre) => genreLabel(genre, language)).join(' · ')}</p><Link to={`/movies/${movie.id}`}><h3>{titleFor(movie, language)}</h3></Link><div><span>{movie.duration} {t.duration}</span><Link to={`/booking/${movie.id}`} className="card-book">{t.book}<ArrowRight size={14} /></Link></div></div>
  </article>
}

function CatalogPage() {
  const t = useCopy()
  const { language } = useLanguage()
  const { movies, loading } = useMovies()
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState('Все')
  const [age, setAge] = useState('Все')
  const [sort, setSort] = useState('rating')
  const [page, setPage] = useState(1)
  const filtered = useMemo(() => {
    const found = movies.filter((movie) =>
      titleFor(movie, language).toLowerCase().includes(query.toLowerCase()) &&
      (genre === 'Все' || movieMatchesGenre(movie, genre)) &&
      (age === 'Все' || movie.age === age))
    return [...found].sort((a, b) => sort === 'price' ? a.price - b.price : b.rating - a.rating)
  }, [query, genre, age, sort, language])
  useEffect(() => setPage(1), [query, genre, age, sort])
  const genres = ['Все', ...new Set(movies.flatMap((movie) => genresForMovie(movie)))]
  const pageCount = Math.ceil(filtered.length / 8)
  const pageMovies = filtered.slice((page - 1) * 8, page * 8)
  const activeFilter = query || (genre !== 'Все' ? genre : age !== 'Все' ? age : t.all)
  return <main className="page-shell catalog-page">
    <div className="catalog-intro"><div><p className="eyebrow"><span className="live-dot" />CINEMAX · {t.movies}</p><h1>{t.catalogTitle}</h1><p>{t.catalogSub}</p></div><div className="catalog-stats"><span><b>{loading ? '—' : movies.length.toString().padStart(2, '0')}</b> {t.movies.toLowerCase()}</span><span className="stat-divider" /><span><b>{loading ? '—' : movies.length ? (movies.reduce((sum, item) => sum + Number(item.rating || 0), 0) / movies.length).toFixed(1) : '—'}</b> <Star size={13} fill="currentColor" /></span></div></div>
    <div className="catalog-toolbar">
      <label className="search-field"><Search size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} aria-label={t.search} data-testid="search-input" /></label>
      <label className="select-filter"><SlidersHorizontal size={15} /><select value={genre} onChange={(e) => setGenre(e.target.value)} aria-label={t.all} data-testid="filter-category">{genres.map((item) => <option key={item} value={item}>{item === 'Все' ? t.all : genreLabel(item, language)}</option>)}</select><ChevronDown size={14} /></label>
      <label className="select-filter sort-filter"><ArrowDownWideNarrow size={15} /><select value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t.sort} data-testid="filter-price"><option value="rating">{t.sort}</option><option value="price">Сначала дешевле</option></select><ChevronDown size={14} /></label>
      <label className="select-filter"><span className="age-filter-label">{t.ageLabel}</span><select value={age} onChange={(e) => setAge(e.target.value)} aria-label={t.ageLabel}><option value="Все">{t.allAges}</option>{['6+', '12+', '16+', '18+'].map((value) => <option key={value} value={value}>{value}</option>)}</select><ChevronDown size={14} /></label>
    </div>
    <div className="catalog-result-row"><span>{t.movies} <b>{loading ? '—' : filtered.length.toString().padStart(2, '0')}</b></span><span>Премьеры этой недели <span className="result-spark">✦</span></span></div>
    {loading ? <p className="loading-state" role="status">{language === 'en' ? 'Loading movies…' : language === 'kg' ? 'Фильмдер жүктөлүүдө…' : 'Загружаем афишу…'}</p> : filtered.length ? <><div className="movie-grid">{pageMovies.map((movie) => <MovieCard key={movie.id} movie={movie} />)}</div>{pageCount > 1 && <nav className="pagination" aria-label="Pagination"><button disabled={page === 1} onClick={() => setPage(page - 1)} aria-label="Previous page"><ArrowLeft size={14} /></button>{Array.from({ length: pageCount }, (_, index) => <button key={index} className={page === index + 1 ? 'current' : ''} onClick={() => setPage(index + 1)}>{index + 1}</button>)}<button disabled={page === pageCount} onClick={() => setPage(page + 1)} aria-label="Next page"><ArrowRight size={14} /></button></nav>}</> : <div className="empty-state"><span className="empty-icon"><Search size={24} /></span><h2>{t.noResults} «{activeFilter}» {t.noResultsEnd}</h2><p>Попробуйте изменить поисковый запрос или выбрать другой жанр или возрастное ограничение.</p><button className="button button-secondary" onClick={() => { setQuery(''); setGenre('Все'); setAge('Все') }}>{t.reset}</button></div>}
  </main>
}

function MovieDetailsPage() {
  const { movieId } = useParams()
  const { language } = useLanguage()
  const t = useCopy()
  const { movies, loading } = useMovies()
  const movie = movies.find((item) => item.id === movieId)
  const { sessions } = useSessions(movieId)
  if (loading) return <main className="page-shell"><p>Загружаем фильм из Firebase…</p></main>
  if (!movie) return <NotFoundPage />
  const description = descriptionFor(movie, language)
  return <main className="page-shell details-page"><Link to="/movies" className="back-link"><ArrowLeft size={15} />{t.back}</Link><div className="detail-hero" style={{ backgroundImage: `linear-gradient(90deg, var(--bg) 6%, rgba(10,13,20,.86) 44%, rgba(10,13,20,.25)), url("${movie.backdrop || ''}")` }}><img src={movie.poster} alt={titleFor(movie, language)} /><div><span className="eyebrow" data-testid="rating"><Star size={13} fill="currentColor" /> {movie.rating} · {movie.year}</span><h1 data-testid="product-title">{titleFor(movie, language)}</h1><p className="detail-genres">{genresForMovie(movie).map((genre) => genreLabel(genre, language)).join(' · ')} <span>·</span> {movie.duration} {t.duration} <span>·</span> {movie.age}</p><p className="detail-description" data-testid="product-description">{description}</p><Link to={`/booking/${movie.id}`} className="button button-primary">{t.book}<ArrowRight size={16} /></Link></div></div><section className="session-section"><div><p className="eyebrow">{t.upcomingSessions}</p><h2>Выберите удобное время</h2></div><div className="detail-times">{sessions.map((item) => <Link className="detail-time" to={`/booking/${movie.id}?session=${encodeURIComponent(item.id)}`} key={item.id}><b>{item.time}</b><span>{item.date} · {item.hall} · {item.price} сом</span></Link>)}{!sessions.length && <p>Пока нет доступных сеансов.</p>}</div></section><section className="detail-about"><h2>{t.details}</h2><p>{description}</p></section></main>
}

function CartPage() {
  const t = useCopy()
  const { language } = useLanguage()
  const { cart, changeSnackQuantity, removeSeat, clearCart, loading: cartLoading, error: cartError } = useCart()
  const { user } = useAuth()
  const { movies } = useMovies()
  const [submitted, setSubmitted] = useState(false)
  const [completedOrderId, setCompletedOrderId] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [notificationWarning, setNotificationWarning] = useState('')
  const [telegramWarning, setTelegramWarning] = useState('')
  const total = cart.seats.reduce((sum, item) => sum + item.price, 0) + cart.snacks.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const submitOrder = async (event) => {
    event.preventDefault()
    if (sending) return
    if (!user) { setError('Войдите в аккаунт, чтобы заказ сохранился в истории и панели администратора.'); return }
    if (cartLoading) { setError('Подождите, пока корзина загрузится.'); return }
    if (!cart.seats.length && !cart.snacks.length) { setError('Сначала добавьте билет или товар в заказ.'); return }
    if (cart.seats.some((seat) => !isUpcomingSession(seat))) { setError(t.expiredSeats); return }
    if (!event.currentTarget.checkValidity()) { setError('Заполните имя и телефон, чтобы отправить заказ.'); return }
    const form = new FormData(event.currentTarget)
    const customerName = String(form.get('name') || '').trim()
    if (!customerName) { setError('Введите имя, чтобы отправить заказ.'); return }
    if (!/^\+?[\d\s()-]{10,18}$/.test(String(form.get('phone') || ''))) { setError('Введите номер телефона в международном формате, например +996 555 123 456.'); return }
    setError('')
    setSending(true)
    try {
      const orderId = `CMX-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
      await saveOrder({
        uid: user.uid,
        orderId,
        customerName,
        customerEmail: user.email || '',
        phone: String(form.get('phone') || ''),
        seats: cart.seats.map(({ sessionId, movieId, movieTitle, date, time, hall, seat, price }) => ({
          sessionId, movieId, movieTitle, date, time, hall, seat, price: Number(price),
        })),
        snacks: cart.snacks.map(({ id, name, emoji, price, quantity }) => ({
          id, name, emoji: getSnackEmoji({ name, emoji }), price: Number(price), quantity: Number(quantity),
        })),
        total,
        status: 'new',
      })

      const apiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
      try {
        const response = await fetch(`${apiUrl}/api/telegram/order`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId,
            customerName,
            customerEmail: user.email || '',
            phone: String(form.get('phone') || ''),
            seats: cart.seats,
            snacks: cart.snacks,
            total,
          }),
        })
        if (response.status === 503) throw new Error('Telegram не настроен на сервере.')
        if (response.status === 502) throw new Error('Telegram не принял уведомление.')
        if (response.status === 429) throw new Error('Слишком много попыток отправки в Telegram.')
        if (response.status === 500 && response.headers.get('content-type')?.includes('text/plain')) {
          throw new Error('Локальный API заказов не запущен.')
        }
        if (!response.ok) throw new Error(`Telegram API вернул ошибку (${response.status}).`)
      } catch (telegramError) {
        console.error('Order was saved but Telegram notification failed:', telegramError)
        const reason = telegramError instanceof Error ? telegramError.message : 'Не удалось отправить уведомление.'
        setTelegramWarning(`Заказ сохранён, но Telegram не получил уведомление: ${reason} Администратор увидит заказ в панели.`)
      }
      if (!clearCart()) {
        setNotificationWarning('Заказ сохранён, но не удалось очистить локальную корзину.')
      }
      setCompletedOrderId(orderId)
      setSubmitted(true)
    } catch (checkoutError) {
      console.error('Order notification failed:', checkoutError)
      const message = checkoutError?.code === 'permission-denied'
        ? 'Firebase запретил сохранение заказа. Проверьте вход и опубликуйте firestore.rules.'
        : checkoutError instanceof TypeError
          ? 'Не удалось связаться с сервисом заказов.'
          : checkoutError instanceof Error ? checkoutError.message : 'Не удалось сохранить заказ.'
      setError(`${message} Корзина сохранена, оплата не списана.`)
    } finally {
      setSending(false)
    }
  }
  if (submitted) return <main className="page-shell success-page"><div className="success-card"><span className="success-check"><Check size={28} /></span><p className="eyebrow">CINEMAX · {t.telegramOrder}</p><h1>{telegramWarning ? 'Заказ сохранён' : t.success}</h1><p>{telegramWarning ? 'Заказ записан в Firebase; администратор увидит его в панели.' : t.successSub}</p>{telegramWarning && <p className="form-error" role="status">{telegramWarning}</p>}{notificationWarning && <p className="form-error" role="status">{notificationWarning}</p>}<div className="ticket-code"><Ticket size={17} /><span>{t.orderNumber}: {completedOrderId}</span><span className="ticket-status">{telegramWarning ? 'СОХРАНЁН' : t.sent}</span></div><Link to="/movies" className="button button-primary">{t.continue}<ArrowRight size={15} /></Link></div></main>
  return <main className="page-shell cart-page"><Link to="/movies" className="back-link"><ArrowLeft size={15} />{t.continue}</Link><div className="page-title"><p className="eyebrow">CINEMAX · CHECKOUT</p><h1>{t.cart}</h1></div><div className="cart-layout"><section className="panel cart-list"><h2>Билеты <span>{cart.seats.length}</span></h2>{cart.seats.length ? cart.seats.map((item) => { const movie = movies.find((film) => film.id === item.movieId); const movieTitle = movie ? titleFor(movie, language) : item.movieTitle; return <div className="cart-line" key={item.id}>{(movie?.poster || item.moviePoster) && <img src={movie?.poster || item.moviePoster} alt={movieTitle} />}<div className="cart-line-info"><b>{movieTitle}</b><span>{item.time} · {item.hall} · {item.seat.replace('-', ' ряд · ')} место</span></div><strong>{item.price} сом</strong><button className="remove-button" onClick={() => removeSeat(item.id)} aria-label={`${t.remove}: ${movieTitle}`}><X size={16} /></button></div> }) : <p className="cart-empty-line">{t.emptyCart} — <Link to="/movies">выберите фильм и сеанс</Link>.</p>}
      <div className="cart-snacks-title"><h2>Снеки <span>{cart.snacks.reduce((sum, item) => sum + item.quantity, 0)}</span></h2><Link to="/" className="text-link">Добавить <ArrowRight size={14} /></Link></div>
      {cart.snacks.length ? cart.snacks.map((item) => <div className="snack-cart-line" key={item.id}><span className="snack-emoji">{getSnackEmoji(item)}</span><div><b>{item.name}</b><small>{item.price} сом · шт.</small></div><div className="quantity-control"><button aria-label={t.minus} onClick={() => changeSnackQuantity(item.id, -1)}>−</button><span>{item.quantity}</span><button aria-label={t.plus} onClick={() => changeSnackQuantity(item.id, 1)}>+</button></div><strong>{item.price * item.quantity} сом</strong></div>) : <p className="cart-empty-line">Попкорн, напитки и комбо — добавьте к заказу на странице бронирования.</p>}
    </section><section className="panel payment-panel"><p className="eyebrow">{t.telegramOrder}</p><h2>{t.orderContact}</h2><form onSubmit={submitOrder} className="payment-form" noValidate data-testid="checkout-form"><FloatingInput label={t.name} name="name" placeholder={t.enterName} autoComplete="name" required /><FloatingInput label={t.phone} name="phone" type="tel" autoComplete="tel" required placeholder="+996" />{!user && <p className="order-auth-note">Чтобы сохранить заказ и увидеть его в истории, <Link to="/login">войдите</Link> или <Link to="/register">зарегистрируйтесь</Link>.</p>}{(error || cartError) && <p className="form-error" role="alert">{error || cartError}</p>}<div className="payment-total"><span>{t.total}</span><strong data-testid="cart-total">{total.toLocaleString('ru-RU')} <small>сом</small></strong></div><button className="button button-primary pay-button" type="submit" disabled={!user || cartLoading || sending} data-testid="checkout-submit">{sending ? t.sending : t.pay}<ArrowRight size={16} /></button><p className="payment-safe"><Check size={13} />Заказ сохраняется в Firebase и отправляется администратору в Telegram.</p></form></section></div></main>
}

function FloatingInput({ label, name, type = 'text', defaultValue = '', placeholder = ' ', ...props }) {
  const handleChange = (event) => {
    event.currentTarget.parentElement.classList.toggle('has-value', Boolean(event.target.value))
    props.onChange?.(event)
  }
  const inputProps = { ...props, name, placeholder, onChange: handleChange }
  if (props.value === undefined) inputProps.defaultValue = defaultValue
  const hasPlaceholder = placeholder.trim().length > 0
  return <label className={`floating-field ${defaultValue ? 'has-value' : ''} ${hasPlaceholder ? 'has-placeholder' : ''}`}>{type === 'password' ? <PasswordInput {...inputProps} /> : <input {...inputProps} type={type} />}<span>{label}</span></label>
}

function FavoritesPage() {
  const t = useCopy()
  const { favorites } = useFavorites()
  const { movies } = useMovies()
  const savedMovies = movies.filter((movie) => favorites.includes(movie.id))
  return <main className="page-shell catalog-page"><div className="page-title"><p className="eyebrow">CINEMAX · COLLECTION</p><h1>{t.favoritesTitle}</h1></div>{savedMovies.length ? <div className="movie-grid">{savedMovies.map((movie) => <MovieCard key={movie.id} movie={movie} />)}</div> : <div className="empty-state"><span className="empty-icon"><Heart size={24} /></span><h2>{t.emptyFavorites}</h2><p>Нажмите на сердечко на карточке фильма, чтобы сохранить его здесь.</p><Link to="/movies" className="button button-primary">{t.browse}<ArrowRight size={15} /></Link></div>}</main>
}

function PasswordChecklist({ value }) {
  const t = useCopy()
  if (!value) return null
  const rules = [[value.length >= 8, t.passLength], [/\d/.test(value), t.passNumber], [/[A-Z]/.test(value), t.passUpper]]
  return <ul className="password-checklist">{rules.map(([passed, label]) => <li className={passed ? 'passed' : ''} key={label}><span>{passed && <Check size={11} />}</span>{label}</li>)}</ul>
}

function AuthPage({ mode }) {
  const t = useCopy()
  const { user, loading, signIn, signUp, signInWithGoogle } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  if (loading) return <main className="page-shell"><p>Проверяем вход…</p></main>
  if (user) return <Navigate to="/profile" replace />
  const register = mode === 'register'
  const submit = async (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') || '').trim()
    const pass = String(form.get('password') || '')
    if (register && !String(form.get('name') || '').trim()) { setError('Введите имя, которое будет указано в вашем профиле.'); return }
    if (!email || !pass) { setError('Заполните электронную почту и пароль, чтобы продолжить.'); return }
    if (register && (pass.length < 8 || !/\d/.test(pass) || !/[A-Z]/.test(pass))) {
      setError('Пароль должен содержать минимум 8 символов, цифру и заглавную букву.')
      return
    }
    if (!email.includes('@')) { setError('Введите корректный адрес электронной почты, например name@example.com.'); return }
    setSubmitting(true)
    setError('')
    try {
      if (register) await signUp(String(form.get('name') || '').trim(), email, pass)
      else await signIn(email, pass)
      navigate('/profile')
    } catch (authError) {
      setError(authError.message || 'Не удалось выполнить вход через Firebase Authentication.')
    } finally {
      setSubmitting(false)
    }
  }
  const continueWithGoogle = async () => {
    setSubmitting(true)
    setError('')
    try {
      await signInWithGoogle()
      navigate('/profile')
    } catch (authError) {
      if (authError.code === 'auth/operation-not-allowed') {
        setError('В Firebase Console включите Google в Authentication → Sign-in method.')
      } else if (authError.code === 'auth/unauthorized-domain') {
        setError('Добавьте домен сайта в Firebase Authentication → Settings → Authorized domains.')
      } else if (authError.code === 'auth/popup-blocked') {
        setError('Разрешите всплывающие окна для сайта и попробуйте ещё раз.')
      } else {
        setError(authError.message || 'Не удалось войти через Google.')
      }
    } finally {
      setSubmitting(false)
    }
  }
  return <main className="auth-page"><div className="auth-art"><div className="auth-art-orb" /><div className="auth-art-content"><span className="brand-mark"><Clapperboard size={19} /></span><p className="eyebrow">YOUR PRIVATE CINEMA</p><h2>Кино — это<br />больше, чем экран.</h2><p>Бронируйте любимые места и собирайте вечера, которые запомнятся.</p><div className="auth-art-bottom"><span>01</span><i /><span>БЛИЖЕ К ИСТОРИИ</span></div></div></div><section className="auth-form-wrap"><Link to="/" className="auth-back"><ArrowLeft size={15} />CineMax</Link><div className="auth-form-card"><p className="eyebrow">CINEMAX ACCOUNT</p><h1>{register ? t.register : t.login}</h1><p className="auth-subtitle">Войдите, чтобы управлять билетами и избранным.</p><form onSubmit={submit} noValidate className="auth-form">{register && <FloatingInput label={t.name} name="name" autoComplete="name" required />}<FloatingInput label={t.email} name="email" type="email" autoComplete="email" required data-testid="auth-email" /><FloatingInput label={t.password} name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} required value={password} onChange={(event) => setPassword(event.target.value)} data-testid="auth-password" /><PasswordChecklist value={register ? password : ''} />{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-primary auth-submit" disabled={submitting} data-testid="auth-submit">{register ? t.register : t.login}<ArrowRight size={16} /></button><div className="auth-divider"><span />или<span /></div><button type="button" className="google-button" onClick={continueWithGoogle} disabled={submitting}><span>G</span>Продолжить с Google</button></form><p className="auth-switch">{register ? 'Уже есть аккаунт?' : 'Впервые в CineMax?'} <Link to={register ? '/login' : '/register'}>{register ? t.login : t.register}</Link></p></div><p className="auth-legal">Продолжая, вы соглашаетесь с условиями использования CineMax.</p></section></main>
}

function ProfilePage() {
  const t = useCopy()
  const { user, loading, signOut } = useAuth()
  const { orders } = useOrders()
  if (loading) return <main className="page-shell"><p>Загружаем профиль…</p></main>
  if (!user) return <Navigate to="/login" replace />
  return <main className="page-shell profile-page"><p className="eyebrow">CINEMAX · ACCOUNT</p><h1>{t.profile}</h1><section className="panel profile-card"><div className="profile-avatar">{user.name.slice(0, 1).toUpperCase()}</div><div><h2>{user.name}</h2><p>{user.email}</p><span className="profile-role">{user.role === 'admin' ? 'ADMIN' : 'CINEMAX MEMBER'}</span></div><button className="button button-secondary" onClick={() => signOut()} data-testid="auth-logout"><LogOut size={15} />{t.signOut}</button></section><section className="profile-history"><div><h2>История заказов</h2>{orders.length ? orders.map((order) => <p key={order.id}>Заказ {order.orderId || order.id} · {order.total} сом · {order.status === 'new' ? 'Новый' : order.status || 'Новый'}</p>) : <p>Оформленные заказы появятся здесь после сохранения в Firebase.</p>}</div><Link to="/movies" className="button button-primary">{t.browse}<ArrowRight size={15} /></Link></section></main>
}

function AdminPage() {
  return <AdminDashboard />
}

function NotFoundPage() {
  return <main className="page-shell not-found"><span>404</span><h1>Кажется, сеанс не найден</h1><p>Проверьте адрес страницы или вернитесь к афише.</p><Link to="/movies" className="button button-primary">На главную<ArrowRight size={15} /></Link></main>
}

function Footer() {
  return <footer className="footer"><Link to="/" className="brand"><span className="brand-mark"><Clapperboard size={16} /></span><span>Cine<span>Max</span></span></Link><span>Кино начинается с выбора.</span><span>© 2026 CINEMAX</span></footer>
}

const chatCopy = {
  ru: {
    greeting: 'Здравствуйте! Я ИИ-помощник CineMax. Задайте вопрос о фильмах, сеансах или заказе.',
    subtitle: 'Ответы ИИ · не отправляйте личные данные',
    close: 'Закрыть чат',
    thinking: 'Печатает…',
    placeholder: 'Напишите вопрос…',
    send: 'Отправить сообщение',
    notConfigured: 'ИИ-помощник ещё не подключён. Попросите администратора настроить его.',
    rateLimited: 'Слишком много сообщений. Подождите минуту и попробуйте снова.',
    providerLimit: 'У ИИ-провайдера достигнут лимит или закончилась квота. Проверьте оплату и лимиты API.',
    unavailable: 'Не удалось связаться с ИИ-помощником. Проверьте подключение и попробуйте снова.',
    failed: 'Не удалось получить ответ. Попробуйте задать вопрос ещё раз.',
    suggestions: ['Какие фильмы сейчас идут?', 'Как выбрать места на сеанс?', 'Как оформить заказ?'],
  },
  kg: {
    greeting: 'Саламатсызбы! Мен CineMax AI жардамчысымын. Фильм, сеанс же буйрутма тууралуу сураңыз.',
    subtitle: 'AI жооп берет · жеке маалыматты жибербеңиз',
    close: 'Чатты жабуу',
    thinking: 'Жооп даярдалып жатат…',
    placeholder: 'Суроо жазыңыз…',
    send: 'Билдирүү жөнөтүү',
    notConfigured: 'AI жардамчысы азырынча туташтырыла элек. Администраторго кайрылыңыз.',
    rateLimited: 'Билдирүүлөр өтө көп. Бир мүнөттөн кийин кайра аракет кылыңыз.',
    providerLimit: 'AI провайдеринин чеги же квотасы бүттү. API төлөмүн жана лимиттерин текшериңиз.',
    unavailable: 'AI жардамчысына туташуу мүмкүн болгон жок. Байланышты текшерип, кайра аракет кылыңыз.',
    failed: 'Жооп алуу мүмкүн болгон жок. Суроону кайра берип көрүңүз.',
    suggestions: ['Азыр кайсы фильмдер көрсөтүлүүдө?', 'Сеанска орундарды кантип тандайм?', 'Буйрутманы кантип жасайм?'],
  },
  en: {
    greeting: 'Hello! I’m the CineMax AI assistant. Ask me about movies, showtimes, or orders.',
    subtitle: 'AI answers · don’t share personal data',
    close: 'Close chat',
    thinking: 'Thinking…',
    placeholder: 'Ask a question…',
    send: 'Send message',
    notConfigured: 'The AI assistant is not connected yet. Please contact the administrator.',
    rateLimited: 'Too many messages. Wait a minute and try again.',
    providerLimit: 'The AI provider reached a rate limit or ran out of quota. Check API billing and usage limits.',
    unavailable: 'Could not reach the AI assistant. Check your connection and try again.',
    failed: 'Could not get a reply. Please try asking again.',
    suggestions: ['What movies are showing?', 'How do I choose seats?', 'How do I place an order?'],
  },
}

function ChatBotWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([{ role: 'assistant', content: chatCopy.ru.greeting }])
  const [question, setQuestion] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const messagesEnd = useRef(null)
  const { language } = useLanguage()
  const { movies } = useMovies()
  const { sessions } = useAllSessions()
  const copy = chatCopy[language] || chatCopy.ru
  const context = {
    movies: movies.filter((movie) => titleFor(movie, language).trim()).slice(0, 4).map((movie) => ({
      title: titleFor(movie, language).slice(0, 80),
      genres: genresForMovie(movie).map((genre) => genreLabel(genre, language)).join(', ').slice(0, 60),
      year: String(movie.year || '').slice(0, 10),
      rating: String(movie.rating || '').slice(0, 10),
      age: String(movie.age || '').slice(0, 10),
      duration: String(movie.duration || '').slice(0, 10),
      price: String(movie.price ?? '').slice(0, 12),
    })),
    sessions: sessions.filter(isUpcomingSession).map((session) => ({
      movie: titleFor(movies.find((movie) => movie.id === session.movieId), language).slice(0, 80),
      date: String(session.date || '').slice(0, 10),
      time: String(session.time || '').slice(0, 8),
      hall: String(session.hall || '').slice(0, 60),
      price: String(session.price ?? '').slice(0, 12),
    })).filter((session) => session.movie.trim()).slice(0, 8),
  }
  useEffect(() => {
    setMessages((current) => current.length === 1 && current[0].role === 'assistant'
      ? [{ role: 'assistant', content: copy.greeting }]
      : current)
  }, [copy.greeting])
  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, sending, error, open])

  const sendMessage = async (value = question) => {
    const content = value.trim()
    if (!content || sending) return
    const conversation = [...messages, { role: 'user', content }]
    setMessages(conversation)
    setQuestion('')
    setError('')
    setSending(true)
    try {
      if (!firebaseFunctions) throw new Error(copy.notConfigured)
      const callChat = httpsCallable(firebaseFunctions, 'chatWithGemini')
      const result = await callChat({
        messages: conversation.slice(-4).map(({ role, content: text }) => ({ role, content: text })),
        context,
      })
      const reply = result.data?.reply
      if (typeof reply !== 'string' || !reply.trim()) throw new Error(copy.failed)
      setMessages((current) => [...current, { role: 'assistant', content: reply.trim() }])
    } catch (requestError) {
      const code = requestError.code || ''
      if (code === 'functions/failed-precondition') setError(copy.notConfigured)
      else if (code === 'functions/resource-exhausted') setError(copy.rateLimited)
      else if (code === 'functions/unavailable') setError(copy.unavailable)
      else setError(requestError.message || copy.failed)
    } finally {
      setSending(false)
    }
  }

  return <div className={`chat-widget ${open ? 'chat-open' : ''}`}>
    {open && <section className="chat-panel" aria-label="CineMax support chat">
      <div className="chat-head"><span className="chat-avatar"><MessageCircle size={16} /></span><span><b>CineMax AI</b><small>{copy.subtitle}</small></span><button className="chat-close" onClick={() => setOpen(false)} aria-label={copy.close}><X size={15} /></button></div>
      <div className="chat-messages" aria-live="polite">
        {messages.map((message, index) => <p key={`${message.role}-${index}`} className={`chat-message ${message.role === 'user' ? 'is-user' : 'is-assistant'}`}>{message.content}</p>)}
        {sending && <p className="chat-message is-assistant chat-loading">{copy.thinking}</p>}
        <div ref={messagesEnd} />
      </div>
      {messages.length === 1 && <div className="chat-questions">{copy.suggestions.map((suggestion) => <button key={suggestion} disabled={sending} onClick={() => sendMessage(suggestion)}>{suggestion}<ArrowRight size={12} /></button>)}</div>}
      {error && <p className="chat-error" role="alert">{error}</p>}
      <form className="chat-compose" onSubmit={(event) => { event.preventDefault(); sendMessage() }}>
        <input value={question} maxLength={700} onChange={(event) => setQuestion(event.target.value)} placeholder={copy.placeholder} aria-label={copy.placeholder} disabled={sending} />
        <button className="chat-send" type="submit" aria-label={copy.send} disabled={!question.trim() || sending}><ArrowRight size={15} /></button>
      </form>
    </section>}
    <button className="chat-launcher" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label={open ? 'Закрыть CineMax Bot' : 'Открыть CineMax Bot'}>
      <span className="chat-launch-icon"><MessageCircle size={16} /></span>{open ? copy.close : 'CineMax AI'}<span className="chat-status-dot" />
    </button>
  </div>
}

function App() {
  const { error, clearError } = useFirestoreStatus()
  return <div className="app"><Header />{error && <div className="firebase-error" role="alert"><span>Firebase: {error}</span><button onClick={clearError} aria-label="Закрыть сообщение">×</button></div>}<AppRouter pages={{ home: <HomePage />, booking: <BookingPage />, catalog: <CatalogPage />, sessions: <SessionsPage />, movieDetails: <MovieDetailsPage />, cart: <CartPage />, favorites: <FavoritesPage />, login: <AuthPage mode="login" />, register: <AuthPage mode="register" />, profile: <ProfilePage />, admin: <AdminPage />, notFound: <NotFoundPage /> }} /><ChatBotWidget /><Footer /></div>
}

export default App
