import { ArrowRight, CalendarDays, Clapperboard, Clock3, Ticket } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAllSessions, useMovies } from '../hooks/useFirestoreData'
import { useLanguage } from '../contexts'
import { titleFor } from '../utils/movie'
import { isUpcomingSession } from '../utils/session'

const copy = {
  ru: {
    title: 'Расписание сеансов',
    subtitle: 'Выберите фильм, время и зал.',
    loading: 'Загружаем расписание…',
    empty: 'Пока нет доступных сеансов.',
    browse: 'Посмотреть афишу',
    deleted: 'Фильм удалён',
    book: 'Выбрать места',
  },
  kg: {
    title: 'Сеанстардын жадыбалы',
    subtitle: 'Фильмди, убакытты жана залды тандаңыз.',
    loading: 'Жадыбал жүктөлүүдө…',
    empty: 'Азырынча жеткиликтүү сеанс жок.',
    browse: 'Афишаны көрүү',
    deleted: 'Фильм өчүрүлгөн',
    book: 'Орун тандоо',
  },
  en: {
    title: 'Showtimes',
    subtitle: 'Choose a movie, time, and auditorium.',
    loading: 'Loading showtimes…',
    empty: 'No showtimes are available yet.',
    browse: 'Browse movies',
    deleted: 'Movie unavailable',
    book: 'Choose seats',
  },
}

export default function SessionsPage() {
  const { language } = useLanguage()
  const { movies, loading: moviesLoading } = useMovies()
  const { sessions, loading: sessionsLoading } = useAllSessions(movies)
  const text = copy[language] || copy.ru
  const locale = language === 'kg' ? 'ky-KG' : language === 'en' ? 'en-US' : 'ru-RU'
  const movieById = new Map(movies.map((movie) => [movie.id, movie]))
  const upcomingSessions = sessions.filter((session) => isUpcomingSession(session))

  return (
    <main className="page-shell sessions-page">
      <div className="page-title">
        <p className="eyebrow"><span className="live-dot" />CINEMAX · {language === 'en' ? 'SCHEDULE' : language === 'kg' ? 'ЖАДЫБАЛ' : 'РАСПИСАНИЕ'}</p>
        <h1>{text.title}</h1>
        <p>{text.subtitle}</p>
      </div>
      {moviesLoading || sessionsLoading
        ? <p className="loading-state" role="status">{text.loading}</p>
        : upcomingSessions.length
          ? <div className="session-list">{upcomingSessions.map((session) => {
            const movie = movieById.get(session.movieId)
            const date = session.date
              ? new Date(`${session.date}T12:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })
              : ''
            return (
              <article className="session-list-item" key={session.id}>
                {movie?.poster
                  ? <img src={movie.poster} alt="" loading="lazy" />
                  : <span className="session-poster-placeholder" aria-hidden="true"><Clapperboard size={20} /></span>}
                <div className="session-list-details">
                  <h2>{movie ? titleFor(movie, language) : text.deleted}</h2>
                  <p><CalendarDays size={14} />{date}<Clock3 size={14} />{session.time}<Ticket size={14} />{session.hall}</p>
                </div>
                <strong>{Number(session.price ?? movie?.price ?? 0).toLocaleString(locale)} сом</strong>
                {movie && <Link className="button button-primary" to={`/booking/${movie.id}?session=${encodeURIComponent(session.id)}`}>{text.book}<ArrowRight size={15} /></Link>}
              </article>
            )
          })}</div>
          : <div className="empty-state">
            <span className="empty-icon"><CalendarDays size={24} /></span>
            <h2>{text.empty}</h2>
            <Link to="/movies" className="button button-primary">{text.browse}<ArrowRight size={15} /></Link>
          </div>}
    </main>
  )
}
