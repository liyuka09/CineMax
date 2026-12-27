import { useState } from 'react'
import { ArrowRight, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { genreLabel, genresForMovie, movieMatchesGenre, titleFor } from '../../utils/movie'

const tabs = {
  ru: [{ id: 'all', label: 'Все фильмы' }, { id: 'popular', label: 'Популярные' }, { id: 'new', label: 'Новинки' }],
  kg: [{ id: 'all', label: 'Бардык фильмдер' }, { id: 'popular', label: 'Популярдуу' }, { id: 'new', label: 'Жаңылар' }],
  en: [{ id: 'all', label: 'All movies' }, { id: 'popular', label: 'Popular' }, { id: 'new', label: 'New releases' }],
}

const railCopy = {
  ru: { title: 'Сегодня в кино', empty: 'По вашему запросу фильмов не найдено', loading: 'Загружаем афишу…', all: 'Вся афиша' },
  kg: { title: 'Бүгүн кинодо', empty: 'Сурамыңыз боюнча фильм табылган жок', loading: 'Афиша жүктөлүүдө…', all: 'Бардык афиша' },
  en: { title: 'Now showing', empty: 'No movies match your search', loading: 'Loading movies…', all: 'Full lineup' },
}

export default function MovieRail({ movies, language, query, activeCategory, onClearCategory, loading = false }) {
  const [activeTab, setActiveTab] = useState('all')
  const text = railCopy[language] || railCopy.ru
  const tabItems = tabs[language] || tabs.ru
  const filteredMovies = movies.filter((movie) => {
    const movieGenres = genresForMovie(movie)
    const matchesQuery = `${titleFor(movie, language)} ${movieGenres.map((genre) => genreLabel(genre, language)).join(' ')} ${movieGenres.join(' ')}`.toLowerCase().includes(query.trim().toLowerCase())
    return matchesQuery && movieMatchesGenre(movie, activeCategory)
  })
  const visibleMovies = filteredMovies.filter((movie) => {
    if (activeTab === 'popular') return movie.rating >= 8.2
    if (activeTab === 'new') return movie.year >= 2023
    return true
  }).slice(0, 6)

  return (
    <section className="home-movies-section" aria-labelledby="home-movies-title" aria-busy={loading}>
      <div className="home-movies-heading">
        <div><p className="home-section-kicker">BIG STORIES · BIG SCREEN</p><h2 id="home-movies-title">{text.title}</h2></div>
        <Link to="/movies" className="home-all-link">{text.all}<ArrowRight size={15} /></Link>
      </div>
      <div className="home-movie-tabs" role="tablist" aria-label={language === 'en' ? 'Movie filters' : language === 'kg' ? 'Фильм чыпкалары' : 'Фильтры фильмов'}>
        {tabItems.map((tab) => <button key={tab.id} role="tab" aria-selected={activeTab === tab.id} className={activeTab === tab.id ? 'is-active' : ''} onClick={() => setActiveTab(tab.id)}>{tab.label}</button>)}
      </div>
      {visibleMovies.length ? (
        <div className="home-movie-rail">
          {visibleMovies.map((movie) => (
            <Link to={`/movies/${movie.id}`} className="home-movie-card" key={movie.id}>
              <span className="home-movie-poster"><img src={movie.poster} alt="" loading="lazy" /><span className="home-movie-rating"><Star size={12} fill="currentColor" />{movie.rating}</span></span>
              <span className="home-movie-info"><b>{titleFor(movie, language)}</b><span>{movie.year} <i /> {genreLabel(genresForMovie(movie)[0], language) || '—'}</span></span>
            </Link>
          ))}
        </div>
      ) : <p className="home-empty-results" role={loading ? 'status' : undefined}>{loading ? text.loading : text.empty}{!loading && activeCategory && <button onClick={onClearCategory} aria-label={language === 'en' ? 'Clear genre filter' : language === 'kg' ? 'Жанр чыпкасын тазалоо' : 'Сбросить фильтр жанра'}>×</button>}</p>}
    </section>
  )
}
