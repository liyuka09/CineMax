import { useMemo, useState } from 'react'
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, Bell, CalendarDays,
  ChevronDown, CircleDollarSign, Clapperboard, CreditCard, Film, LayoutDashboard, LogOut,
  MoreHorizontal, Pencil, Plus, Search, Settings, ShoppingBag, Ticket, Trash2, TrendingUp, X,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { movies as initialMovies, titleFor } from '../data'
import { useAuth, useLanguage } from '../contexts'

const navigation = [
  { section: 'Основное', items: [
    { path: '/admin/overview', label: 'Обзор', icon: LayoutDashboard },
    { path: '/admin/movies', label: 'Фильмы и карточки', icon: Film },
    { path: '/admin/orders', label: 'Операции и заказы', icon: ShoppingBag },
    { path: '/admin/reports', label: 'Отчёты', icon: BarChart3 },
  ] },
  { section: 'Система', items: [
    { path: '/admin/analytics', label: 'Аналитика', icon: Activity },
    { path: '/admin/settings', label: 'Настройки', icon: Settings },
  ] },
]

const sampleOperations = [
  { id: 'CM-2048', name: 'Билеты · Дюна: Часть вторая', category: 'Онлайн-бронирование', date: 'Сегодня, 14:32', amount: '+ 900 сом', positive: true },
  { id: 'CM-2047', name: 'Комбо «Киноночь»', category: 'Бар кинотеатра', date: 'Сегодня, 13:18', amount: '+ 490 сом', positive: true },
  { id: 'CM-2046', name: 'Возврат · Интерстеллар', category: 'Возврат билета', date: 'Сегодня, 11:06', amount: '− 400 сом', positive: false },
  { id: 'CM-2045', name: 'Билеты · Оппенгеймер', category: 'Онлайн-бронирование', date: 'Вчера, 20:44', amount: '+ 840 сом', positive: true },
]

const revenueBars = [38, 52, 43, 74, 59, 83, 66, 94, 72, 100, 79, 89]

const initialForm = {
  title: '',
  genre: '',
  year: String(new Date().getFullYear()),
  rating: '8.0',
  price: '400',
  age: '12+',
  description: '',
}

export default function AdminDashboard() {
  const { user, signOut } = useAuth()
  const { language } = useLanguage()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarSearch, setSidebarSearch] = useState('')
  const [dateRange, setDateRange] = useState('Последние 7 дней')
  const [movieList, setMovieList] = useState(initialMovies)
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(initialForm)

  const adminEmail = import.meta.env.VITE_ADMIN_EMAIL?.trim().toLowerCase()
  const adminPassword = import.meta.env.VITE_ADMIN_PASSWORD
  const hasAdminAccess = Boolean(adminEmail && adminPassword && user?.role === 'admin' && user.email.toLowerCase() === adminEmail)
  const activeSection = location.pathname === '/admin' || location.pathname === '/admin/overview' ? 'overview' : location.pathname.replace('/admin/', '')
  const activeItem = navigation.flatMap((group) => group.items).find((item) => item.path === location.pathname)
  const title = activeItem?.label || 'Обзор'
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
      title: titleFor(movie, 'ru'),
      genre: movie.genre.join(', '),
      year: String(movie.year),
      rating: String(movie.rating),
      price: String(movie.price),
      age: movie.age,
      description: movie.description,
    })
    setModal({ type: 'edit', movie })
  }

  const saveMovie = (event) => {
    event.preventDefault()
    const updated = {
      ...(modal.movie || {}),
      id: modal.movie?.id || `movie-${Date.now()}`,
      title: {
        ru: form.title,
        kg: modal.movie?.title.kg || form.title,
        en: modal.movie?.title.en || form.title,
      },
      genre: form.genre.split(',').map((genre) => genre.trim()).filter(Boolean),
      year: Number(form.year),
      rating: Number(form.rating),
      price: Number(form.price),
      age: form.age,
      description: form.description,
      poster: modal.movie?.poster || initialMovies[0].poster,
      backdrop: modal.movie?.backdrop || initialMovies[0].backdrop,
      duration: modal.movie?.duration || 120,
    }
    setMovieList((current) => modal.type === 'edit'
      ? current.map((movie) => movie.id === updated.id ? updated : movie)
      : [updated, ...current])
    setModal(null)
  }

  const deleteMovie = () => {
    setMovieList((current) => current.filter((movie) => movie.id !== modal.movie.id))
    setModal(null)
  }

  if (!hasAdminAccess) {
    return (
      <main className="page-shell admin-lock">
        <div className="panel">
          <span className="empty-icon"><Settings size={22} /></span>
          <h1>Требуется доступ администратора</h1>
          <p>{adminEmail && adminPassword ? 'Войдите под настроенной учётной записью администратора.' : 'Сначала задайте VITE_ADMIN_EMAIL и VITE_ADMIN_PASSWORD в локальном .env.'}</p>
          <Link className="button button-primary" to="/login">Перейти ко входу<ArrowRight size={15} /></Link>
        </div>
      </main>
    )
  }

  return (
    <main className="admin-dashboard" data-testid="admin-panel">
      <aside className="admin-sidebar">
        <Link to="/admin" className="admin-brand"><span className="admin-brand-icon"><Clapperboard size={17} /></span><span>Cine<span>Max</span><small>CONTROL ROOM</small></span></Link>
        <label className="admin-side-search"><Search size={15} /><input value={sidebarSearch} onChange={(event) => setSidebarSearch(event.target.value)} placeholder="Поиск по меню" aria-label="Поиск по меню" /></label>
        <div className="admin-nav-groups">
          {filteredNavigation.map((group) => <div className="admin-nav-group" key={group.section}><p>{group.section}</p>{group.items.map(({ path, label, icon: Icon }) => <Link key={path} to={path} className={location.pathname === path ? 'is-active' : ''}><Icon size={16} /><span>{label}</span>{path === '/admin/orders' && <i>4</i>}</Link>)}</div>)}
        </div>
        <section className="admin-promo-card"><span><TrendingUp size={15} /></span><b>Рост за неделю</b><strong>+12,8%</strong><small>Выручка кинотеатра</small><Link to="/admin/reports">Смотреть отчёт<ArrowRight size={12} /></Link></section>
        <div className="admin-profile-card"><span className="admin-avatar">{user.name.slice(0, 1).toUpperCase()}</span><span><b>{user.name}</b><small>Администратор</small></span><button aria-label="Выйти" data-testid="auth-logout" onClick={() => { signOut(); navigate('/login') }}><LogOut size={15} /></button></div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div><p>Панель управления <span>/</span> {title}</p><h1>{activeSection === 'overview' ? `Добрый день, ${user.name}` : title}</h1></div>
          <div className="admin-top-actions"><label className="admin-date-select"><CalendarDays size={15} /><select value={dateRange} onChange={(event) => setDateRange(event.target.value)} aria-label="Период отчёта"><option>Последние 7 дней</option><option>Последние 30 дней</option><option>Этот год</option></select><ChevronDown size={13} /></label><button className="admin-notifications" aria-label="Уведомления"><Bell size={17} /><i /></button><span className="admin-top-avatar">{user.name.slice(0, 1).toUpperCase()}</span></div>
        </header>

        {activeSection === 'overview' && <OverviewDashboard movieCount={movieList.length} />}
        {(activeSection === 'movies' || activeSection === 'products') && <MovieManagement movies={movieList} language={language} onCreate={openCreate} onEdit={openEdit} onDetails={(movie) => setModal({ type: 'details', movie })} onDelete={(movie) => setModal({ type: 'delete', movie })} />}
        {(activeSection === 'orders' || activeSection === 'transactions') && <OperationsPage />}
        {activeSection === 'reports' && <SimpleAdminPage title="Отчёты" description="Сводные отчёты по билетам, сеансам и продажам бара." />}
        {activeSection === 'analytics' && <AnalyticsPage />}
        {activeSection === 'settings' && <SettingsPage />}

        <footer className="admin-footer"><span>Демо-режим · данные панели не подключены к API</span><span>© CINEMAX 2026</span></footer>
      </section>

      {modal && <AdminModal modal={modal} form={form} setForm={setForm} onClose={() => setModal(null)} onSave={saveMovie} onDelete={deleteMovie} language={language} />}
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

function OverviewDashboard({ movieCount }) {
  return (
    <div className="admin-overview">
      <div className="admin-overview-meta"><p>Ключевые показатели за выбранный период</p><span><i />Обновлено несколько минут назад</span></div>
      <section className="admin-metrics">
        <MetricCard label="Общая выручка" value="842 500 сом" change="12,8% к прошлой неделе" icon={CircleDollarSign} bars="0,25 12,20 23,23 35,10 48,18 60,8 72,14 84,4 100,8" />
        <MetricCard label="Продано билетов" value="1 284" change="8,2% к прошлой неделе" icon={Ticket} bars="0,24 12,17 24,20 36,12 48,18 60,7 72,12 84,5 100,8" />
        <MetricCard label="Средний чек" value="656 сом" change="4,6% к прошлой неделе" icon={CreditCard} bars="0,26 12,18 24,21 36,14 48,17 60,9 72,12 84,5 100,7" />
        <MetricCard label="Активные фильмы" value={String(movieCount).padStart(2, '0')} change="В текущей афише" icon={Film} trend="down" bars="0,20 12,16 24,20 36,12 48,18 60,14 72,18 84,12 100,15" />
      </section>

      <div className="admin-chart-grid">
        <section className="admin-panel revenue-panel">
          <div className="admin-panel-heading"><div><span>ВЫРУЧКА</span><h2>Динамика продаж</h2></div><button>По неделям<ChevronDown size={13} /></button></div>
          <div className="revenue-summary"><strong>842 500 <small>сом</small></strong><span className="positive"><ArrowUpRight size={14} />12,8%</span></div>
          <div className="revenue-chart"><div className="chart-y-labels"><span>1 000k</span><span>750k</span><span>500k</span><span>250k</span><span>0</span></div><div className="revenue-plot"><div className="chart-grid-lines"><i /><i /><i /><i /><i /></div><div className="revenue-bars">{revenueBars.map((height, index) => <span key={index} className={index === 9 ? 'highlight' : ''} style={{ height: `${height}%` }} title={`${height}%`} />)}</div><div className="chart-x-labels"><span>ПН</span><span>ВТ</span><span>СР</span><span>ЧТ</span><span>ПТ</span><span>СБ</span><span>ВС</span></div></div></div>
          <div className="revenue-legend"><span><i />Продажа билетов</span><span><i />Бар и комбо</span></div>
        </section>
        <section className="admin-panel expenses-panel">
          <div className="admin-panel-heading"><div><span>РАСХОДЫ</span><h2>Структура продаж</h2></div><button aria-label="Дополнительные действия"><MoreHorizontal size={17} /></button></div>
          <div className="expense-donut-wrap"><div className="expense-donut"><div><strong>842k</strong><small>сом</small></div></div><div className="expense-legend"><span><i />Билеты <b>68%</b></span><span><i />Бар <b>21%</b></span><span><i />Прочее <b>11%</b></span></div></div>
          <div className="expense-footnote"><span>Основной доход</span><strong>Продажа билетов <ArrowRight size={13} /></strong></div>
        </section>
      </div>

      <div className="admin-lower-grid">
        <OperationsTable compact />
        <section className="admin-panel cashflow-panel">
          <div className="admin-panel-heading"><div><span>ДЕНЕЖНЫЙ ПОТОК</span><h2>Приход и расход</h2></div><button><MoreHorizontal size={17} /></button></div>
          <div className="cashflow-totals"><span>Приход <b>842 500 сом</b></span><span>Расход <b>126 400 сом</b></span></div>
          <svg className="cashflow-chart" viewBox="0 0 500 145" role="img" aria-label="График прихода и расхода денежных средств"><defs><linearGradient id="cashflow-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#c6f36b" stopOpacity=".23" /><stop offset="1" stopColor="#c6f36b" stopOpacity="0" /></linearGradient></defs><path d="M0 115 C35 98 52 107 82 84 S130 103 162 65 S218 89 248 60 S301 82 330 43 S386 72 414 34 S463 45 500 18 V145 H0Z" fill="url(#cashflow-fill)" /><path d="M0 115 C35 98 52 107 82 84 S130 103 162 65 S218 89 248 60 S301 82 330 43 S386 72 414 34 S463 45 500 18" fill="none" stroke="#c6f36b" strokeWidth="3" /><path d="M0 135 C42 126 58 133 92 116 S145 129 179 110 S226 122 261 101 S309 119 345 95 S397 111 432 91 S472 99 500 82" fill="none" stroke="#8a9aaf" strokeWidth="2" strokeDasharray="5 6" /></svg>
          <div className="cashflow-axis"><span>ПН</span><span>ВТ</span><span>СР</span><span>ЧТ</span><span>ПТ</span><span>СБ</span><span>ВС</span></div>
        </section>
      </div>

      <div className="admin-lower-grid admin-bottom-grid">
        <section className="admin-panel goals-panel"><div className="admin-panel-heading"><div><span>ЦЕЛИ</span><h2>План месяца</h2></div><button><MoreHorizontal size={17} /></button></div><div className="goal-row"><div><span>Выручка</span><b>842 500 / 1 000 000 сом</b></div><div className="goal-progress"><i style={{ width: '84%' }} /></div><small>84% плана</small></div><div className="goal-row"><div><span>Продажа билетов</span><b>1 284 / 1 500 шт.</b></div><div className="goal-progress blue"><i style={{ width: '72%' }} /></div><small>72% плана</small></div><div className="goal-row"><div><span>Средний рейтинг</span><b>8,4 / 9,0</b></div><div className="goal-progress purple"><i style={{ width: '93%' }} /></div><small>93% плана</small></div></section>
        <section className="admin-panel analytics-panel"><div className="admin-panel-heading"><div><span>АНАЛИТИКА</span><h2>Популярность жанров</h2></div><Link to="/admin/analytics">Подробнее<ArrowRight size={13} /></Link></div><div className="genre-analytics">{[['Фантастика', 82], ['Драма', 67], ['Комедия', 49], ['Приключения', 36]].map(([genre, value]) => <div key={genre}><span>{genre}</span><div><i style={{ width: `${value}%` }} /></div><b>{value}%</b></div>)}</div></section>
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
        {filteredMovies.map((movie) => <div className="admin-table-row" key={movie.id}><button className="admin-movie-title" onClick={() => onDetails(movie)}><img src={movie.poster} alt={`Постер фильма «${titleFor(movie, language)}»`} /><span><b>{titleFor(movie, language)}</b><small>{movie.age} · {movie.duration} мин</small></span></button><span>{movie.genre[0]}</span><span>{movie.year}</span><span className="admin-rating">★ {movie.rating}</span><span>{movie.price} сом</span><span className="admin-row-actions"><button onClick={() => onEdit(movie)} aria-label={`Изменить ${titleFor(movie, language)}`}><Pencil size={14} /></button><button onClick={() => onDelete(movie)} aria-label={`Удалить ${titleFor(movie, language)}`} data-testid="admin-delete"><Trash2 size={14} /></button></span></div>)}
        {!filteredMovies.length && <p className="admin-no-results">Фильмы не найдены.</p>}
      </div>
    </section>
  )
}

function OperationsTable({ compact = false }) {
  const operations = compact ? sampleOperations.slice(0, 4) : sampleOperations
  return (
    <section className={`admin-panel operations-panel ${compact ? 'is-compact' : ''}`}>
      <div className="admin-panel-heading"><div><span>ПОСЛЕДНИЕ ОПЕРАЦИИ</span><h2>{compact ? 'Последние операции' : 'Операции и заказы'}</h2></div>{compact ? <Link to="/admin/orders">Все операции<ArrowRight size={13} /></Link> : <button><MoreHorizontal size={17} /></button>}</div>
      <div className="admin-operations-table"><div className="admin-operation-row admin-operation-head"><span>ОПЕРАЦИЯ</span><span>ДАТА</span><span>СУММА</span><span>СТАТУС</span></div>{operations.map((operation) => <div className="admin-operation-row" key={operation.id}><span className="admin-operation-name"><i className={operation.positive ? 'received' : 'returned'}>{operation.positive ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}</i><span><b>{operation.name}</b><small>{operation.category} · {operation.id}</small></span></span><span>{operation.date}</span><strong className={operation.positive ? 'positive' : 'negative'}>{operation.amount}</strong><span className="operation-status">Завершено</span></div>)}</div>
      <p className="admin-demo-note">Показаны демонстрационные операции — данные не загружены из API.</p>
    </section>
  )
}

function OperationsPage() {
  return <OperationsTable />
}

function AnalyticsPage() {
  return <section className="admin-panel admin-simple-panel"><span>АНАЛИТИКА</span><h2>Показатели кинотеатра</h2><p>Распределение выручки по категориям и популярность жанров представлены в обзоре. Источник данных сейчас демонстрационный.</p><Link className="button button-secondary" to="/admin">Вернуться к обзору<ArrowRight size={14} /></Link></section>
}

function SimpleAdminPage({ title, description }) {
  return <section className="admin-panel admin-simple-panel"><span>РАЗДЕЛ АДМИНИСТРИРОВАНИЯ</span><h2>{title}</h2><p>{description}</p><p className="admin-demo-note">Для подключения актуальных сведений настройте API в переменной VITE_API_URL.</p></section>
}

function SettingsPage() {
  return <section className="admin-panel admin-simple-panel"><span>СИСТЕМА</span><h2>Настройки кинотеатра</h2><p>Текущая конфигурация: валюта — сом, язык интерфейса — русский, часовой пояс — Бишкек.</p><p className="admin-demo-note">Административные учётные данные задаются в локальном .env и не хранятся в исходном коде.</p></section>
}

function AdminModal({ modal, form, setForm, onClose, onSave, onDelete, language }) {
  const movieTitle = modal.movie ? titleFor(modal.movie, language) : ''
  if (modal.type === 'delete') {
    return <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="admin-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="admin-modal-title"><button className="admin-modal-close" onClick={onClose} aria-label="Закрыть"><X size={17} /></button><span className="admin-confirm-icon"><Trash2 size={20} /></span><h2 id="admin-modal-title">Удалить фильм?</h2><p>Фильм «{movieTitle}» будет удалён из локального списка админ-панели.</p><div><button className="button button-secondary" onClick={onClose}>Отмена</button><button className="button admin-danger-button" onClick={onDelete} data-testid="admin-delete">Удалить</button></div></section></div>
  }
  if (modal.type === 'details') {
    return <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="admin-modal admin-details-modal" role="dialog" aria-modal="true" aria-labelledby="admin-modal-title"><button className="admin-modal-close" onClick={onClose} aria-label="Закрыть"><X size={17} /></button><img src={modal.movie.poster} alt={`Постер фильма «${movieTitle}»`} /><div><span className="home-section-kicker">КАРТОЧКА ФИЛЬМА</span><h2 id="admin-modal-title">{movieTitle}</h2><p>{modal.movie.year} · {modal.movie.genre.join(' / ')} · {modal.movie.age}</p><p>{modal.movie.description}</p><strong>{modal.movie.price} сом · рейтинг {modal.movie.rating}</strong></div></section></div>
  }
  return <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><form className="admin-modal admin-editor-modal" onSubmit={onSave} role="dialog" aria-modal="true" aria-labelledby="admin-modal-title"><button className="admin-modal-close" type="button" onClick={onClose} aria-label="Закрыть"><X size={17} /></button><span className="home-section-kicker">КАТАЛОГ ФИЛЬМОВ</span><h2 id="admin-modal-title">{modal.type === 'edit' ? 'Редактировать фильм' : 'Добавить фильм'}</h2><label>Название<input required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label><div className="admin-form-grid"><label>Жанры<input required value={form.genre} onChange={(event) => setForm({ ...form, genre: event.target.value })} placeholder="Драма, Фантастика" /></label><label>Год<input required type="number" value={form.year} onChange={(event) => setForm({ ...form, year: event.target.value })} /></label><label>Рейтинг<input required type="number" min="0" max="10" step=".1" value={form.rating} onChange={(event) => setForm({ ...form, rating: event.target.value })} /></label><label>Цена билета<input required type="number" min="0" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} /></label><label>Возрастной рейтинг<select value={form.age} onChange={(event) => setForm({ ...form, age: event.target.value })}><option>6+</option><option>12+</option><option>16+</option><option>18+</option></select></label></div><label>Описание<textarea rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label><div className="admin-modal-actions"><button className="button button-secondary" type="button" onClick={onClose}>Отмена</button><button className="button button-primary" type="submit">{modal.type === 'edit' ? 'Сохранить изменения' : 'Добавить фильм'}</button></div></form></div>
}
