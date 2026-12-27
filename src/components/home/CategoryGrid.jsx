import { Clapperboard, Drama, Heart, Rocket, Sparkles, Swords } from 'lucide-react'
import { movieMatchesGenre } from '../../utils/movie'
const categories = [
  { genre: 'Фантастика', icon: Rocket, title: { ru: 'Фантастика', kg: 'Фантастика', en: 'Sci-fi' } },
  { genre: 'Драма', icon: Drama, title: { ru: 'Драма', kg: 'Драма', en: 'Drama' } },
  { genre: 'Комедия', icon: Heart, title: { ru: 'Комедия', kg: 'Комедия', en: 'Comedy' } },
  { genre: 'Приключения', icon: Sparkles, title: { ru: 'Приключения', kg: 'Укмуштуу окуялар', en: 'Adventure' } },
  { genre: 'Мультфильм', icon: Clapperboard, title: { ru: 'Мультфильмы', kg: 'Мультфильмдер', en: 'Animation' } },
  { genre: 'Боевик', icon: Swords, title: { ru: 'Боевик', kg: 'Экшн', en: 'Action' } },
]

export default function CategoryGrid({ movies, language, activeCategory, onSelect, loading = false }) {
  const countLabel = (count) => {
    if (language === 'en') return count === 1 ? 'title' : 'titles'
    if (language === 'kg') return 'фильм'
    const lastTwo = count % 100
    const last = count % 10
    if (last === 1 && lastTwo !== 11) return 'фильм'
    if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return 'фильма'
    return 'фильмов'
  }
  const loadingText = language === 'en' ? 'Loading…' : language === 'kg' ? 'Жүктөлүүдө…' : 'Загрузка…'

  return (
    <section className="home-categories-section" aria-labelledby="home-categories-title">
      <div className="home-section-heading">
        <div><p className="home-section-kicker">CHOOSE YOUR MOOD</p><h2 id="home-categories-title">{language === 'en' ? 'Browse by category' : language === 'kg' ? 'Жанр боюнча тандаңыз' : 'Выбирайте по настроению'}</h2></div>
        <span>{language === 'en' ? 'Genres' : language === 'kg' ? 'Жанрлар' : 'Жанры'}</span>
      </div>
      <div className="home-category-grid">
        {categories.map(({ genre, icon: Icon, title }) => {
          const count = movies.filter((movie) => movieMatchesGenre(movie, genre)).length
          const selected = activeCategory === genre
          return (
            <button key={genre} className={`home-category-card ${selected ? 'is-selected' : ''}`} onClick={() => onSelect(selected ? '' : genre)} aria-pressed={selected} disabled={loading} aria-busy={loading}>
              <span className="home-category-icon"><Icon size={19} /></span>
              <span className="home-category-name">{title[language] || title.ru}</span>
              <span className="home-category-count">{loading ? loadingText : `${count} ${countLabel(count)}`}</span>
              <span className="home-category-arrow">↗</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
