import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { movies, titleFor } from '../../data'

const promoIds = ['interstellar', 'dune-2', 'oppenheimer']

const copy = {
  ru: { tag: 'Фильм месяца', title: 'Время для большой истории', action: 'Выбрать сеанс' },
  kg: { tag: 'Айдын фильми', title: 'Чоң окуяга убакыт келди', action: 'Сеансты тандоо' },
  en: { tag: 'Featured this month', title: 'Make room for a great story', action: 'Choose a showtime' },
}

export default function PromoBlock({ language }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const featuredMovies = promoIds.map((id) => movies.find((movie) => movie.id === id)).filter(Boolean)
  const movie = featuredMovies[activeIndex]
  const text = copy[language] || copy.ru

  if (!movie) return null

  return (
    <section className="home-promo" aria-label={text.tag}>
      <div className="home-promo-poster"><img src={movie.poster} alt={titleFor(movie, language)} loading="lazy" /></div>
      <div className="home-promo-copy">
        <p className="home-section-kicker">{text.tag} <span>·</span> {movie.year}</p>
        <h2>{titleFor(movie, language)}</h2>
        <p className="home-promo-headline">{text.title}</p>
        <p className="home-promo-description">{movie.description}</p>
        <Link className="button button-primary" to={`/booking/${movie.id}`}>{text.action}<ArrowRight size={16} /></Link>
      </div>
      <div className="home-promo-indicators" role="group" aria-label="Выбрать фильм месяца">
        {featuredMovies.map((item, index) => <button key={item.id} className={index === activeIndex ? 'is-active' : ''} onClick={() => setActiveIndex(index)} aria-label={`Фильм ${index + 1}`} aria-pressed={index === activeIndex}><span />{String(index + 1).padStart(2, '0')}</button>)}
      </div>
    </section>
  )
}
