import { useMemo, useState } from 'react'
import {
  Activity, Armchair, ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, CalendarDays,
  ChevronDown, CircleDollarSign, Clapperboard, CreditCard, Film, LayoutDashboard, LogOut,
  Pencil, Plus, Search, Settings, ShoppingBag, Ticket, Trash2, TrendingUp, X,
} from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { descriptionFor, genreLabel, genresForMovie, normalizeGenres, titleFor } from '../utils/movie'
import { getSnackEmoji, snackEmojiOptions } from '../utils/snack'
import { getBishkekDate, getNextShowtime } from '../utils/session'
import { useAuth, useFirestoreStatus, useLanguage } from '../contexts'
import { useAllSessions, useHalls, useMovies, useOrders, useSnacks } from '../hooks/useFirestoreData'
import { removeHall, removeMovie, removeSession, removeSnack, saveHall, saveMovie, saveSession, saveSnack } from '../services/firestore'

const navigation = [
  { section: 'Основное', items: [
    { path: '/admin/overview', label: 'Обзор', icon: LayoutDashboard },
    { path: '/admin/movies', label: 'Фильмы и карточки', icon: Film },
    { path: '/admin/sessions', label: 'Сеансы', icon: Ticket },
    { path: '/admin/halls', label: 'Управление залами', icon: Armchair },
    { path: '/admin/snacks', label: 'Снеки', icon: ShoppingBag },
    { path: '/admin/orders', label: 'Операции и заказы', icon: ShoppingBag },
    { path: '/admin/reports', label: 'Отчёты', icon: BarChart3 },
  ] },
  { section: 'Система', items: [
    { path: '/admin/analytics', label: 'Аналитика', icon: Activity },
    { path: '/admin/settings', label: 'Настройки', icon: Settings },
  ] },
]

const initialForm = {
  titleRu: '',
  titleKg: '',
  titleEn: '',
  genre: '',
  year: String(new Date().getFullYear()),
  rating: '8.0',
  price: '400',
  age: '12+',
  descriptionRu: '',
  descriptionKg: '',
  descriptionEn: '',
  poster: '',
  backdrop: '',
  duration: '120',
}

export default function AdminDashboard() {
  const { user, loading: authLoading, signOut } = useAuth()
  const { language } = useLanguage()
  const { reportError } = useFirestoreStatus()
  const { movies, loading: moviesLoading } = useMovies()
  const { snacks } = useSnacks()
  const { halls, loading: hallsLoading } = useHalls()
  const { sessions, loading: sessionsLoading } = useAllSessions()
  const { orders } = useOrders()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarSearch, setSidebarSearch] = useState('')
  const [dateRange, setDateRange] = useState('Последние 7 дней')
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(initialForm)

  const hasAdminAccess = user?.role === 'admin'
  const activeSection = location.pathname === '/admin' || location.pathname === '/admin/overview' ? 'overview' : location.pathname.replace('/admin/', '')
  const activeItem = navigation.flatMap((group) => group.items).find((item) => item.path === location.pathname)
  const title = activeItem?.label || 'Обзор'
  const periodDays = dateRange === 'Последние 7 дней' ? 7 : dateRange === 'Последние 30 дней' ? 30 : 365
  const periodOrders = orders.filter((order) => {
    const date = order.createdAt?.toDate?.()
    return date && date.getTime() >= Date.now() - periodDays * 24 * 60 * 60 * 1000
  })
  const filteredNavigation = useMemo(() => navigation.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.label.toLowerCase().includes(sidebarSearch.toLowerCase())),
  })).filter((group) => group.items.length), [sidebarSearch])

  const openCreate = () => {
    setForm(initialForm)
    setModal({ type: 'create' })
  }

  const openEdit = (movie) => {
    setForm({
      titleRu: titleFor(movie, 'ru'),
      titleKg: titleFor(movie, 'kg'),
      titleEn: titleFor(movie, 'en'),
      genre: genresForMovie(movie).join(', '),
      year: String(movie.year),
      rating: String(movie.rating),
      price: String(movie.price),
      age: movie.age,
      descriptionRu: descriptionFor(movie, 'ru'),
      descriptionKg: descriptionFor(movie, 'kg'),
      descriptionEn: descriptionFor(movie, 'en'),
      poster: movie.poster || '',
      backdrop: movie.backdrop || '',
      duration: String(movie.duration || 120),
    })
    setModal({ type: 'edit', movie })
  }

  const saveMovieHandler = async (event) => {
    event.preventDefault()
    const updated = {
      title: {
        ru: form.titleRu.trim(),
        kg: form.titleKg.trim(),
        en: form.titleEn.trim(),
      },
      genre: normalizeGenres(form.genre),
      year: Number(form.year),
      rating: Number(form.rating),
      price: Number(form.price),
      age: form.age,
      description: {
        ru: form.descriptionRu,
        kg: form.descriptionKg,
        en: form.descriptionEn,
      },
      poster: form.poster,
      backdrop: form.backdrop,
      duration: Number(form.duration),
    }
    try {
      await saveMovie(updated, modal.movie?.id)
      setModal(null)
    } catch (error) {
      reportError(error)
    }
  }

  const deleteMovie = async () => {
    try {
      await removeMovie(modal.movie.id)
      setModal(null)
    } catch (error) {
      reportError(error)
    }
  }

  if (authLoading) return <main className="page-shell"><p>Проверяем права администратора…</p></main>
  if (!hasAdminAccess) return <Navigate to="/" replace />
  return (
    <main className="admin-dashboard" data-testid="admin-panel">
      <aside className="admin-sidebar">
        <Link to="/admin" className="admin-brand"><span className="admin-brand-icon"><Clapperboard size={17} /></span><span>Cine<span>Max</span><small>CONTROL ROOM</small></span></Link>
        <label className="admin-side-search"><Search size={15} /><input value={sidebarSearch} onChange={(event) => setSidebarSearch(event.target.value)} placeholder="Поиск по меню" aria-label="Поиск по меню" /></label>
        <div className="admin-nav-groups">
          {filteredNavigation.map((group) => <div className="admin-nav-group" key={group.section}><p>{group.section}</p>{group.items.map(({ path, label, icon: Icon }) => <Link key={path} to={path} className={location.pathname === path ? 'is-active' : ''}><Icon size={16} /><span>{label}</span>{path === '/admin/orders' && orders.length > 0 && <i>{orders.length}</i>}</Link>)}</div>)}
        </div>
        <section className="admin-promo-card"><span><TrendingUp size={15} /></span><b>Данные Firebase</b><strong>{orders.length}</strong><small>Оформленных заказов</small><Link to="/admin/reports">Смотреть отчёт<ArrowRight size={12} /></Link></section>
        <div className="admin-profile-card"><span className="admin-avatar">{user.name.slice(0, 1).toUpperCase()}</span><span><b>{user.name}</b><small>Администратор</small></span><button aria-label="Выйти" data-testid="auth-logout" onClick={() => { signOut(); navigate('/login') }}><LogOut size={15} /></button></div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div><p>Панель управления <span>/</span> {title}</p><h1>{activeSection === 'overview' ? `Добрый день, ${user.name}` : title}</h1></div>
          <div className="admin-top-actions"><label className="admin-date-select"><CalendarDays size={15} /><select value={dateRange} onChange={(event) => setDateRange(event.target.value)} aria-label="Период отчёта"><option>Последние 7 дней</option><option>Последние 30 дней</option><option>Этот год</option></select><ChevronDown size={13} /></label><span className="admin-top-avatar">{user.name.slice(0, 1).toUpperCase()}</span></div>
        </header>

        {activeSection === 'overview' && <OverviewDashboard movieCount={movies.length} orders={periodOrders} />}
        {(activeSection === 'movies' || activeSection === 'products') && <MovieManagement movies={movies} language={language} onCreate={openCreate} onEdit={openEdit} onDetails={(movie) => setModal({ type: 'details', movie })} onDelete={(movie) => setModal({ type: 'delete', movie })} />}
        {activeSection === 'snacks' && <SnackManagement snacks={snacks} onSave={async (snack) => { try { await saveSnack(snack) } catch (error) { reportError(error); throw error } }} onDelete={async (id) => { try { await removeSnack(id) } catch (error) { reportError(error); throw error } }} />}
        {activeSection === 'sessions' && <SessionManagement movies={movies} sessions={sessions} halls={halls} loading={moviesLoading || hallsLoading || sessionsLoading} onSave={async (session) => { try { await saveSession(session) } catch (error) { reportError(error); throw error } }} onDelete={async (id) => { try { await removeSession(id) } catch (error) { reportError(error); throw error } }} />}
        {activeSection === 'halls' && <HallManagement halls={halls} onSave={async (hall) => { try { await saveHall(hall) } catch (error) { reportError(error); throw error } }} onDelete={async (id) => { try { await removeHall(id) } catch (error) { reportError(error); throw error } }} />}
        {(activeSection === 'orders' || activeSection === 'transactions') && <OperationsPage />}
        {activeSection === 'reports' && <SimpleAdminPage title="Отчёты" description="Сводные отчёты по билетам, сеансам и продажам бара." />}
        {activeSection === 'analytics' && <AnalyticsPage />}
        {activeSection === 'settings' && <SettingsPage />}

        <footer className="admin-footer"><span>Данные каталога, сеансов и заказов синхронизируются с Firebase</span><span>© CINEMAX 2026</span></footer>
      </section>

      {modal && <AdminModal modal={modal} form={form} setForm={setForm} onClose={() => setModal(null)} onSave={saveMovieHandler} onDelete={deleteMovie} language={language} />}
    </main>
  )
}

function MetricCard({ label, value, change, icon: Icon, trend = 'up', bars }) {
  return (
    <article className="admin-metric-card">
      <div className="admin-metric-top"><span>{label}</span><span className="admin-metric-icon"><Icon size={16} /></span></div>
      <strong>{value}</strong>
      <div className="admin-metric-bottom"><span className={trend === 'up' ? 'positive' : 'negative'}>{trend === 'up' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{change}</span><svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><polyline points={bars} /></svg></div>
    </article>
  )
}

function OverviewDashboard({ movieCount, orders }) {
  const revenue = orders.reduce((sum, order) => sum + Number(order.total || 0), 0)
  const ticketCount = orders.reduce((sum, order) => sum + (order.seats?.length || 0), 0)
  const snackRevenue = orders.reduce((sum, order) => sum + (order.snacks || []).reduce((items, snack) => items + Number(snack.price || 0) * Number(snack.quantity || 0), 0), 0)
  const ticketRevenue = Math.max(0, revenue - snackRevenue)
  const average = orders.length ? Math.round(revenue / orders.length) : 0
  const daily = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - index))
    const key = date.toLocaleDateString('en-CA')
    return {
      date,
      total: orders.filter((order) => order.createdAt?.toDate?.().toLocaleDateString('en-CA') === key)
        .reduce((sum, order) => sum + Number(order.total || 0), 0),
    }
  })
  const maxDaily = Math.max(...daily.map((item) => item.total), 1)
  const bars = daily.map((item) => Math.max(5, Math.round(item.total / maxDaily * 100)))
  const genreCounts = orders.flatMap((order) => (order.seats || []).flatMap((seat) => seat.genre || []))
    .reduce((counts, genre) => ({ ...counts, [genre]: (counts[genre] || 0) + 1 }), {})
  const genres = Object.entries(genreCounts).sort((a, b) => b[1] - a[1]).slice(0, 4)
  const share = (amount) => revenue ? Math.round(amount / revenue * 100) : 0
  const revenueGoal = Math.min(100, Math.round(revenue / 1000000 * 100))
  const ticketsGoal = Math.min(100, Math.round(ticketCount / 1500 * 100))
  const formatMoney = (amount) => `${amount.toLocaleString('ru-RU')} сом`
  return (
    <div className="admin-overview">
      <div className="admin-overview-meta"><p>Показатели рассчитаны по заказам из Firestore</p><span><i />Обновляется в реальном времени</span></div>
      <section className="admin-metrics">
        <MetricCard label="Общая выручка" value={formatMoney(revenue)} change={`${orders.length} заказов в базе`} icon={CircleDollarSign} bars="0,25 12,20 23,23 35,10 48,18 60,8 72,14 84,4 100,8" />
        <MetricCard label="Продано билетов" value={String(ticketCount)} change="Подтверждённые места" icon={Ticket} bars="0,24 12,17 24,20 36,12 48,18 60,7 72,12 84,5 100,8" />
        <MetricCard label="Средний чек" value={formatMoney(average)} change="По оформленным заказам" icon={CreditCard} bars="0,26 12,18 24,21 36,14 48,17 60,9 72,12 84,5 100,7" />
        <MetricCard label="Активные фильмы" value={String(movieCount).padStart(2, '0')} change="В каталоге Firestore" icon={Film} bars="0,20 12,16 24,20 36,12 48,18 60,14 72,18 84,12 100,15" />
      </section>

      <div className="admin-chart-grid">
        <section className="admin-panel revenue-panel">
          <div className="admin-panel-heading"><div><span>ВЫРУЧКА</span><h2>Динамика продаж</h2></div><span>Последние 7 дней</span></div>
          <div className="revenue-summary"><strong>{formatMoney(revenue)}</strong><span>{orders.length} заказов</span></div>
          <div className="revenue-chart"><div className="chart-y-labels"><span>{formatMoney(maxDaily)}</span><span>{formatMoney(Math.round(maxDaily * .75))}</span><span>{formatMoney(Math.round(maxDaily * .5))}</span><span>{formatMoney(Math.round(maxDaily * .25))}</span><span>0</span></div><div className="revenue-plot"><div className="chart-grid-lines"><i /><i /><i /><i /><i /></div><div className="revenue-bars">{bars.map((height, index) => <span key={index} className={index === bars.length - 1 ? 'highlight' : ''} style={{ height: `${height}%` }} title={formatMoney(daily[index].total)} />)}</div><div className="chart-x-labels">{daily.map(({ date }) => <span key={date.toISOString()}>{date.toLocaleDateString('ru-RU', { weekday: 'short' }).slice(0, 2).toUpperCase()}</span>)}</div></div></div>
          <div className="revenue-legend"><span><i />Продажа билетов</span><span><i />Бар и комбо</span></div>
        </section>
        <section className="admin-panel expenses-panel">
          <div className="admin-panel-heading"><div><span>ЗАКАЗЫ</span><h2>Структура выручки</h2></div></div>
          <div className="expense-donut-wrap"><div className="expense-donut" style={{ background: `conic-gradient(var(--accent) 0 ${share(ticketRevenue)}%, var(--blue) ${share(ticketRevenue)}% 100%)` }}><div><strong>{revenue.toLocaleString('ru-RU')}</strong><small>сом</small></div></div><div className="expense-legend"><span><i />Билеты <b>{share(ticketRevenue)}%</b></span><span><i />Снеки <b>{share(snackRevenue)}%</b></span></div></div>
          <div className="expense-footnote"><span>Данные из заказов</span><strong>{orders.length} заказов <ArrowRight size={13} /></strong></div>
        </section>
      </div>

      <div className="admin-lower-grid">
        <OperationsTable compact />
        <section className="admin-panel cashflow-panel">
          <div className="admin-panel-heading"><div><span>ДЕНЕЖНЫЙ ПОТОК</span><h2>Приход за неделю</h2></div></div>
          <div className="cashflow-totals"><span>Приход <b>{formatMoney(revenue)}</b></span><span>Билеты <b>{formatMoney(ticketRevenue)}</b></span></div>
          <div className="revenue-bars cashflow-bars">{bars.map((height, index) => <span key={index} className={index === bars.length - 1 ? 'highlight' : ''} style={{ height: `${height}%` }} title={formatMoney(daily[index].total)} />)}</div>
          <div className="cashflow-axis">{daily.map(({ date }) => <span key={date.toISOString()}>{date.toLocaleDateString('ru-RU', { weekday: 'short' }).slice(0, 2).toUpperCase()}</span>)}</div>
        </section>
      </div>

      <div className="admin-lower-grid admin-bottom-grid">
        <section className="admin-panel goals-panel"><div className="admin-panel-heading"><div><span>ЦЕЛИ</span><h2>План месяца</h2></div></div><div className="goal-row"><div><span>Выручка</span><b>{formatMoney(revenue)} / 1 000 000 сом</b></div><div className="goal-progress"><i style={{ width: `${revenueGoal}%` }} /></div><small>{revenueGoal}% плана</small></div><div className="goal-row"><div><span>Продажа билетов</span><b>{ticketCount} / 1 500 шт.</b></div><div className="goal-progress blue"><i style={{ width: `${ticketsGoal}%` }} /></div><small>{ticketsGoal}% плана</small></div><div className="goal-row"><div><span>Фильмы в каталоге</span><b>{movieCount}</b></div><div className="goal-progress purple"><i style={{ width: `${Math.min(100, movieCount * 10)}%` }} /></div><small>{movieCount} шт.</small></div></section>
        <section className="admin-panel analytics-panel"><div className="admin-panel-heading"><div><span>АНАЛИТИКА</span><h2>Продажи по жанрам</h2></div><Link to="/admin/analytics">Подробнее<ArrowRight size={13} /></Link></div>{genres.length ? genres.map(([genre, count]) => { const percent = ticketCount ? Math.round(count / ticketCount * 100) : 0; return <div className="genre-analytics" key={genre}><div><span>{genre}</span><div><i style={{ width: `${percent}%` }} /></div><b>{percent}%</b></div></div> }) : <p>Жанровая статистика появится после первых заказов.</p>}</section>
      </div>
    </div>
  )
}

function MovieManagement({ movies, language, onCreate, onEdit, onDetails, onDelete }) {
  const [query, setQuery] = useState('')
  const filteredMovies = movies.filter((movie) => titleFor(movie, language).toLowerCase().includes(query.toLowerCase()))
  return (
    <section className="admin-panel admin-movie-management">
      <div className="admin-management-heading"><div><span>КАТАЛОГ</span><h2>Фильмы и карточки</h2><p>Управление фильмами в афише</p></div><button className="button button-primary" onClick={onCreate} data-testid="admin-add"><Plus size={15} />Добавить фильм</button></div>
      <label className="admin-table-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Найти фильм" aria-label="Найти фильм" /></label>
      <div className="admin-movie-table"><div className="admin-table-row admin-table-head"><span>ФИЛЬМ</span><span>ЖАНР</span><span>ГОД</span><span>РЕЙТИНГ</span><span>ЦЕНА БИЛЕТА</span><span>ДЕЙСТВИЯ</span></div>
        {filteredMovies.map((movie) => <div className="admin-table-row" key={movie.id}><button className="admin-movie-title" onClick={() => onDetails(movie)}>{movie.poster && <img src={movie.poster} alt={`Постер фильма «${titleFor(movie, language)}»`} />}<span><b>{titleFor(movie, language)}</b><small>{movie.age} · {movie.duration} мин</small></span></button><span>{genreLabel(genresForMovie(movie)[0], language) || '—'}</span><span>{movie.year}</span><span className="admin-rating">★ {movie.rating}</span><span>{movie.price} сом</span><span className="admin-row-actions"><button onClick={() => onEdit(movie)} aria-label={`Изменить ${titleFor(movie, language)}`}><Pencil size={14} /></button><button onClick={() => onDelete(movie)} aria-label={`Удалить ${titleFor(movie, language)}`} data-testid="admin-delete"><Trash2 size={14} /></button></span></div>)}
        {!filteredMovies.length && <p className="admin-no-results">Фильмы не найдены.</p>}
      </div>
    </section>
  )
}

function SnackManagement({ snacks, onSave, onDelete }) {
  const emptyForm = { name: '', detail: '', price: '', emoji: 'auto' }
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const submit = async (event) => {
    event.preventDefault()
    try {
      const name = form.name.trim()
      const detail = form.detail.trim()
      await onSave({
        name,
        detail,
        price: Number(form.price),
        emoji: form.emoji === 'auto' ? getSnackEmoji({ name, detail }) : form.emoji,
      })
      setForm(emptyForm)
      setError('')
    } catch (saveError) {
      setError(saveError.message || 'Не удалось сохранить позицию.')
    }
  }
  return (
    <section className="admin-panel admin-movie-management">
      <div className="admin-management-heading"><div><span>КАТАЛОГ</span><h2>Снеки кинотеатра</h2><p>Позиции сохраняются в коллекции snacks Firebase</p></div></div>
      <form onSubmit={submit} className="admin-inline-form">
        <label>Название<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
        <label>Описание<input value={form.detail} onChange={(event) => setForm({ ...form, detail: event.target.value })} /></label>
        <label>Цена<input required type="number" min="0" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} /></label>
        <label>Иконка<select value={form.emoji} onChange={(event) => setForm({ ...form, emoji: event.target.value })}>{snackEmojiOptions.map((option) => <option key={option.value} value={option.value}>{option.value === 'auto' ? option.label : `${option.value} ${option.label}`}</option>)}</select></label>
        <button className="button button-primary" type="submit" data-testid="admin-add"><Plus size={15} />Добавить позицию</button>
      </form>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="admin-simple-list">
        {snacks.map((snack) => <div key={snack.id}><span><b><span className="snack-admin-emoji" aria-hidden="true">{getSnackEmoji(snack)}</span>{snack.name}</b><small>{snack.detail}</small></span><strong>{snack.price} сом</strong><button className="admin-row-actions" onClick={() => onDelete(snack.id)} aria-label={`Удалить ${snack.name}`} data-testid="admin-delete"><Trash2 size={14} /></button></div>)}
        {!snacks.length && <p className="admin-no-results">В Firebase пока нет снеков. Добавьте первую позицию.</p>}
      </div>
    </section>
  )
}

function createSessionForm() {
  return { movieId: '', ...getNextShowtime(), hallId: '', price: '' }
}

function SessionManagement({ movies, sessions, halls, loading, onSave, onDelete }) {
  const [form, setForm] = useState(createSessionForm)
  const [error, setError] = useState('')
  const submit = async (event) => {
    event.preventDefault()
    try {
      const movie = movies.find((item) => item.id === form.movieId)
      const hall = halls.find((item) => item.id === form.hallId)
      if (!movie || !hall) throw new Error('Выберите фильм и зал.')
      await onSave({
        ...form,
        hall: hall.name,
        duration: Number(movie.duration ?? 120),
        price: Number(form.price),
      })
      setError('')
      setForm(createSessionForm())
    } catch (saveError) {
      setError(saveError.message || 'Не удалось сохранить сеанс.')
    }
  }
  return <section className="admin-panel admin-movie-management"><div className="admin-management-heading"><div><span>РАСПИСАНИЕ</span><h2>Сеансы и залы</h2><p>Сеансы и бронирования хранятся в Firebase</p></div></div>{loading && <p className="admin-no-results" role="status">Загружаем фильмы, залы и расписание…</p>}{movies.length ? <form onSubmit={submit} className="admin-inline-form"><label>Фильм<select required value={form.movieId} onChange={(event) => { const movie = movies.find((item) => item.id === event.target.value); setForm({ ...form, movieId: event.target.value, price: movie ? String(movie.price ?? '') : '' }) }}><option value="">Выберите фильм</option>{movies.map((movie) => <option value={movie.id} key={movie.id}>{titleFor(movie, 'ru')}</option>)}</select></label><label>Дата<input required type="date" min={getBishkekDate()} value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></label><label>Время<input required type="time" value={form.time} onChange={(event) => setForm({ ...form, time: event.target.value })} /></label><label>Зал<select required value={form.hallId} onChange={(event) => setForm({ ...form, hallId: event.target.value })}><option value="">Выберите зал</option>{halls.map((hall) => <option value={hall.id} key={hall.id}>{hall.name}</option>)}</select></label><label>Цена<input required type="number" min="0" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} /></label><button className="button button-primary" type="submit" disabled={loading || !halls.length} data-testid="admin-add"><Plus size={15} />Добавить сеанс</button></form> : <p className="admin-no-results">Сначала добавьте фильм в разделе «Фильмы и карточки».</p>}{!halls.length && movies.length > 0 && !loading && <p className="admin-no-results">Сначала создайте зал в разделе «Управление залами».</p>}{error && <p className="form-error" role="alert">{error}</p>}<div className="admin-simple-list">{sessions.map((session) => <div key={session.id}><span><b>{titleFor(movies.find((movie) => movie.id === session.movieId), 'ru') || 'Фильм удалён'}</b><small>{session.date} · {session.time} · {session.hall}</small></span><strong>{session.price} сом</strong><button className="admin-row-actions" onClick={() => onDelete(session.id)} aria-label="Удалить сеанс" data-testid="admin-delete"><Trash2 size={14} /></button></div>)}{!sessions.length && <p className="admin-no-results">Сеансов в Firebase пока нет.</p>}</div></section>
}

function HallManagement({ halls, onSave, onDelete }) {
  const [form, setForm] = useState({ name: '', type: 'Стандартный', rows: '8', seatsPerRow: '10' })
  const [error, setError] = useState('')
  const submit = async (event) => {
    event.preventDefault()
    const rows = Number(form.rows)
    const seatsPerRow = Number(form.seatsPerRow)
    if (rows < 1 || seatsPerRow < 1) {
      setError('Укажите положительное количество рядов и мест.')
      return
    }
    try {
      await onSave({
        name: form.name.trim(),
        type: form.type.trim(),
        rows,
        seatsPerRow,
        capacity: rows * seatsPerRow,
      })
      setForm({ name: '', type: 'Стандартный', rows: '8', seatsPerRow: '10' })
      setError('')
    } catch (saveError) {
      setError(saveError.message || 'Не удалось сохранить зал.')
    }
  }
  return (
    <section className="admin-panel admin-movie-management">
      <div className="admin-management-heading"><div><span>КИНОТЕАТР</span><h2>Управление залами</h2><p>Создавайте залы и задавайте их вместимость</p></div></div>
      <form onSubmit={submit} className="admin-inline-form">
        <label>Название зала<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Например: Зал 1 IMAX" /></label>
        <label>Тип зала<select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}><option>Стандартный</option><option>VIP</option><option>IMAX</option><option>3D</option></select></label>
        <label>Рядов<input required type="number" min="1" value={form.rows} onChange={(event) => setForm({ ...form, rows: event.target.value })} /></label>
        <label>Мест в ряду<input required type="number" min="1" value={form.seatsPerRow} onChange={(event) => setForm({ ...form, seatsPerRow: event.target.value })} /></label>
        <button className="button button-primary" type="submit" data-testid="admin-add"><Plus size={15} />Добавить зал</button>
      </form>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="admin-simple-list">
        {halls.map((hall) => <div key={hall.id}><span><b>{hall.name}</b><small>{hall.type} · {hall.rows} рядов · {hall.seatsPerRow} мест в ряду</small></span><strong>{hall.capacity || hall.rows * hall.seatsPerRow} мест</strong><button className="admin-row-actions" onClick={() => onDelete(hall.id)} aria-label={`Удалить зал ${hall.name}`} data-testid="admin-delete"><Trash2 size={14} /></button></div>)}
        {!halls.length && <p className="admin-no-results">Залов пока нет. Добавьте первый зал.</p>}
      </div>
    </section>
  )
}

function OperationsTable({ compact = false }) {
  const { orders } = useOrders()
  const operations = compact ? orders.slice(0, 4) : orders
  return (
    <section className={`admin-panel operations-panel ${compact ? 'is-compact' : ''}`}>
      <div className="admin-panel-heading"><div><span>ПОСЛЕДНИЕ ОПЕРАЦИИ</span><h2>{compact ? 'Последние операции' : 'Операции и заказы'}</h2></div>{compact && <Link to="/admin/orders">Все операции<ArrowRight size={13} /></Link>}</div>
      <div className="admin-operations-table">
        <div className="admin-operation-row admin-operation-head"><span>ЗАКАЗ И КЛИЕНТ</span><span>ДАТА И ВРЕМЯ</span><span>СУММА</span><span>СТАТУС</span></div>
        {operations.map((order) => {
          const date = order.createdAt?.toDate?.()
          const itemCount = (order.seats?.length || 0) + (order.snacks || []).reduce((sum, item) => sum + (item.quantity || 0), 0)
          const items = [
            ...(order.seats || []).map((seat) => {
              const showtime = [seat.date, seat.time].filter(Boolean).join(' ')
              const place = seat.seat ? `ряд/место ${seat.seat}` : ''
              return `${seat.movieTitle || 'Билет'}${showtime ? ` · ${showtime}` : ''}${seat.hall ? ` · ${seat.hall}` : ''}${place ? ` · ${place}` : ''} · ${Number(seat.price || 0).toLocaleString('ru-RU')} сом`
            }),
            ...(order.snacks || []).map((snack) => `${getSnackEmoji(snack)} ${snack.name || 'Снек'} × ${Number(snack.quantity || 0)} · ${(Number(snack.price || 0) * Number(snack.quantity || 0)).toLocaleString('ru-RU')} сом`),
          ]
          const status = order.status === 'new' ? 'Новый' : order.status || 'Новый'
          return (
            <div className="admin-operation-row" key={order.id}>
              <span className="admin-operation-name">
                <i className="received"><ArrowDownRight size={14} /></i>
                <span className="admin-order-summary">
                  <b>{order.customerName || 'Клиент'} · {itemCount} позиций</b>
                  <small>{order.customerEmail || 'Email не указан'} · {order.phone || 'Телефон не указан'}</small>
                  <small>Заказ {order.orderId || order.id}</small>
                  {items.length > 0 && <ul className="admin-order-items">{items.map((item, index) => <li key={`${order.id}-item-${index}`}>{item}</li>)}</ul>}
                </span>
              </span>
              <span>{date ? date.toLocaleString('ru-RU') : '—'}</span>
              <strong className="positive">{Number(order.total || 0).toLocaleString('ru-RU')} сом</strong>
              <span className="operation-status">{status}</span>
            </div>
          )
        })}
        {!operations.length && <p className="admin-no-results">Заказов в Firestore пока нет.</p>}
      </div>
    </section>
  )
}

function OperationsPage() {
  return <OperationsTable />
}

function AnalyticsPage() {
  return <section className="admin-panel admin-simple-panel"><span>АНАЛИТИКА</span><h2>Показатели кинотеатра</h2><p>Выручка, количество билетов и последние операции рассчитываются по заказам Firestore в обзоре панели.</p><Link className="button button-secondary" to="/admin">Вернуться к обзору<ArrowRight size={14} /></Link></section>
}

function SimpleAdminPage({ title, description }) {
  return <section className="admin-panel admin-simple-panel"><span>РАЗДЕЛ АДМИНИСТРИРОВАНИЯ</span><h2>{title}</h2><p>{description}</p><p className="admin-demo-note">Данные каталога и заказов доступны через Firestore.</p></section>
}

function SettingsPage() {
  return <section className="admin-panel admin-simple-panel"><span>СИСТЕМА</span><h2>Настройки кинотеатра</h2><p>Текущая конфигурация: валюта — сом, язык интерфейса — русский, часовой пояс — Бишкек.</p><p className="admin-demo-note">Роль администратора задаётся документом admins/{'{uid}'} в Firestore. Пароли в клиентской конфигурации не хранятся.</p></section>
}

function AdminModal({ modal, form, setForm, onClose, onSave, onDelete, language }) {
  const movieTitle = modal.movie ? titleFor(modal.movie, language) : ''
  if (modal.type === 'delete') {
    return <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="admin-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="admin-modal-title"><button className="admin-modal-close" onClick={onClose} aria-label="Закрыть"><X size={17} /></button><span className="admin-confirm-icon"><Trash2 size={20} /></span><h2 id="admin-modal-title">Удалить фильм?</h2><p>Фильм «{movieTitle}» будет удалён из каталога Firebase.</p><div><button className="button button-secondary" onClick={onClose}>Отмена</button><button className="button admin-danger-button" onClick={onDelete} data-testid="admin-delete">Удалить</button></div></section></div>
  }
  if (modal.type === 'details') {
    return <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="admin-modal admin-details-modal" role="dialog" aria-modal="true" aria-labelledby="admin-modal-title"><button className="admin-modal-close" onClick={onClose} aria-label="Закрыть"><X size={17} /></button><img src={modal.movie.poster} alt={`Постер фильма «${movieTitle}»`} /><div><span className="home-section-kicker">КАРТОЧКА ФИЛЬМА</span><h2 id="admin-modal-title">{movieTitle}</h2><p>{modal.movie.year} · {genresForMovie(modal.movie).map((genre) => genreLabel(genre, language)).join(' / ')} · {modal.movie.age}</p><p>{descriptionFor(modal.movie, language)}</p><strong>{modal.movie.price} сом · рейтинг {modal.movie.rating}</strong></div></section></div>
  }
  return <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><form className="admin-modal admin-editor-modal" onSubmit={onSave} role="dialog" aria-modal="true" aria-labelledby="admin-modal-title"><button className="admin-modal-close" type="button" onClick={onClose} aria-label="Закрыть"><X size={17} /></button><span className="home-section-kicker">КАТАЛОГ ФИЛЬМОВ</span><h2 id="admin-modal-title">{modal.type === 'edit' ? 'Редактировать фильм' : 'Добавить фильм'}</h2><label>Название на русском<input required value={form.titleRu} onChange={(event) => setForm({ ...form, titleRu: event.target.value })} /></label><label>Название на кыргызском<input required value={form.titleKg} onChange={(event) => setForm({ ...form, titleKg: event.target.value })} /></label><label>Название на английском<input required value={form.titleEn} onChange={(event) => setForm({ ...form, titleEn: event.target.value })} /></label><div className="admin-form-grid"><label>Жанры<input required value={form.genre} onChange={(event) => setForm({ ...form, genre: event.target.value })} placeholder="Драма, Фантастика" /></label><label>Год<input required type="number" value={form.year} onChange={(event) => setForm({ ...form, year: event.target.value })} /></label><label>Рейтинг<input required type="number" min="0" max="10" step=".1" value={form.rating} onChange={(event) => setForm({ ...form, rating: event.target.value })} /></label><label>Цена билета<input required type="number" min="0" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} /></label><label>Длительность, мин<input required type="number" min="1" value={form.duration} onChange={(event) => setForm({ ...form, duration: event.target.value })} /></label><label>Возрастной рейтинг<select value={form.age} onChange={(event) => setForm({ ...form, age: event.target.value })}><option>6+</option><option>12+</option><option>16+</option><option>18+</option></select></label></div><label>Постер URL<input type="url" value={form.poster} onChange={(event) => setForm({ ...form, poster: event.target.value })} /></label><label>Фон URL<input type="url" value={form.backdrop} onChange={(event) => setForm({ ...form, backdrop: event.target.value })} /></label><label>Описание на русском<textarea rows="3" value={form.descriptionRu} onChange={(event) => setForm({ ...form, descriptionRu: event.target.value })} /></label><label>Описание на кыргызском<textarea rows="3" value={form.descriptionKg} onChange={(event) => setForm({ ...form, descriptionKg: event.target.value })} /></label><label>Описание на английском<textarea rows="3" value={form.descriptionEn} onChange={(event) => setForm({ ...form, descriptionEn: event.target.value })} /></label><div className="admin-modal-actions"><button className="button button-secondary" type="button" onClick={onClose}>Отмена</button><button className="button button-primary" type="submit">{modal.type === 'edit' ? 'Сохранить изменения' : 'Добавить фильм'}</button></div></form></div>
}
