import { useState } from 'react'
import { ArrowLeft, ArrowRight, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { descriptionFor, titleFor } from '../../utils/movie'
import { useLanguage } from '../../contexts'

const labels = {
  ru: { tag: 'Премьера недели', action: 'Смотреть сеансы', secondary: 'О фильме', empty: 'Добавьте фильмы через админ-панель', loading: 'Загружаем афишу…' },
  kg: { tag: 'Аптанын премьерасы', action: 'Сеанстарды көрүү', secondary: 'Фильм жөнүндө', empty: 'Админ панелинен фильм кошуңуз', loading: 'Афиша жүктөлүүдө…' },
  en: { tag: 'Premiere of the week', action: 'View showtimes', secondary: 'About the film', empty: 'Add films in the admin panel', loading: 'Loading movies…' },
}

export default function HeroCarousel({ movies, loading = false }) {
  const { language } = useLanguage()
  const [activeIndex, setActiveIndex] = useState(0)
  const copy = labels[language] || labels.ru
  const featuredMovies = [...movies].sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0)).slice(0, 3)
  const slideIndex = activeIndex % Math.max(featuredMovies.length, 1)
  const movie = featuredMovies[slideIndex]
  const showSlide = (index) => setActiveIndex((index + featuredMovies.length) % featuredMovies.length)

  if (!movie) return <section className="home-hero" aria-label="Избранные фильмы" aria-busy={loading}><div className="home-hero-content"><p className="home-eyebrow">{copy.tag}</p><h1>{loading ? copy.loading : copy.empty}</h1></div></section>

  return (
    <section
      className="home-hero"
      aria-label="Избранные фильмы"
      style={{ backgroundImage: `linear-gradient(90deg, rgba(7, 11, 17, .96) 0%, rgba(7, 11, 17, .72) 43%, rgba(7, 11, 17, .08) 100%), linear-gradient(0deg, rgba(7, 11, 17, .62), transparent 55%), url("${movie.backdrop}")` }}
    >
      <div className="home-hero-content" key={movie.id}>
        <p className="home-eyebrow"><span className="home-live-dot" />{copy.tag} <span>·</span> {movie.year}</p>
        <h1>{titleFor(movie, language)}</h1>
        <p className="home-hero-description">{descriptionFor(movie, language)}</p>
        <div className="home-hero-actions">
          <Link className="button button-primary" to={`/booking/${movie.id}`}>{copy.action}<ArrowRight size={16} /></Link>
          <Link className="home-hero-secondary" to={`/movies/${movie.id}`}><Play size={15} />{copy.secondary}</Link>
        </div>
      </div>
      <div className="home-hero-controls">
        <div className="home-slide-count"><b>{String(slideIndex + 1).padStart(2, '0')}</b><span />{String(featuredMovies.length).padStart(2, '0')}</div>
        <div className="home-slide-dots" role="group" aria-label="Выбрать слайд">
          {featuredMovies.map((item, index) => (
            <button key={item.id} className={index === slideIndex ? 'is-active' : ''} onClick={() => showSlide(index)} aria-label={`Слайд ${index + 1}`} aria-pressed={index === slideIndex} />
          ))}
        </div>
        <div className="home-slide-arrows">
          <button onClick={() => showSlide(activeIndex - 1)} aria-label="Предыдущий слайд"><ArrowLeft size={17} /></button>
          <button onClick={() => showSlide(activeIndex + 1)} aria-label="Следующий слайд"><ArrowRight size={17} /></button>
        </div>
      </div>
    </section>
  )
}
