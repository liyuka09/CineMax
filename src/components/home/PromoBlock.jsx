import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { descriptionFor, titleFor } from '../../utils/movie'

const copy = {
  ru: { tag: 'Фильм месяца', title: 'Время для большой истории', action: 'Выбрать сеанс', loading: 'Загружаем афишу…' },
  kg: { tag: 'Айдын фильми', title: 'Чоң окуяга убакыт келди', action: 'Сеансты тандоо', loading: 'Афиша жүктөлүүдө…' },
  en: { tag: 'Featured this month', title: 'Make room for a great story', action: 'Choose a showtime', loading: 'Loading movies…' },
}

export default function PromoBlock({ movies, language, loading = false }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const featuredMovies = [...movies].sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0)).slice(0, 3)
  const slideIndex = activeIndex % Math.max(featuredMovies.length, 1)
  const movie = featuredMovies[slideIndex]
  const text = copy[language] || copy.ru

  if (!movie) return <section className="home-promo" aria-label={text.tag} aria-busy={loading}><div className="home-promo-copy"><p className="home-section-kicker">{text.tag}</p><h2>{loading ? text.loading : language === 'en' ? 'No films yet' : language === 'kg' ? 'Азырынча фильм жок' : 'Пока нет фильмов'}</h2></div></section>

  return (
    <section className="home-promo" aria-label={text.tag}>
      <div className="home-promo-poster"><img src={movie.poster} alt={titleFor(movie, language)} loading="lazy" /></div>
      <div className="home-promo-copy">
        <p className="home-section-kicker">{text.tag} <span>·</span> {movie.year}</p>
        <h2>{titleFor(movie, language)}</h2>
        <p className="home-promo-headline">{text.title}</p>
        <p className="home-promo-description">{descriptionFor(movie, language)}</p>
        <Link className="button button-primary" to={`/booking/${movie.id}`}>{text.action}<ArrowRight size={16} /></Link>
      </div>
      <div className="home-promo-indicators" role="group" aria-label="Выбрать фильм месяца">
        {featuredMovies.map((item, index) => <button key={item.id} className={index === slideIndex ? 'is-active' : ''} onClick={() => setActiveIndex(index)} aria-label={`Фильм ${index + 1}`} aria-pressed={index === slideIndex}><span />{String(index + 1).padStart(2, '0')}</button>)}
      </div>
    </section>
  )
}
