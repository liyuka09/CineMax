import { Search } from 'lucide-react'

const copy = {
  ru: { title: 'Найти свой фильм', subtitle: 'Выберите историю для сегодняшнего вечера.', placeholder: 'Название фильма или жанр' },
  kg: { title: 'Фильмиңизди табыңыз', subtitle: 'Бүгүнкү кечке ылайыктуу окуяны тандаңыз.', placeholder: 'Фильмдин аталышы же жанры' },
  en: { title: 'Find your movie', subtitle: 'Pick a story for tonight.', placeholder: 'Movie title or genre' },
}

export default function HomeSearch({ language, value, onChange }) {
  const text = copy[language] || copy.ru

  return (
    <section className="home-search-section" aria-labelledby="home-search-title">
      <div>
        <p className="home-section-kicker">CINEMAX · DISCOVER</p>
        <h2 id="home-search-title">{text.title}</h2>
        <p>{text.subtitle}</p>
      </div>
      <label className="home-search-field">
        <Search size={19} aria-hidden="true" />
        <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={text.placeholder} aria-label={text.placeholder} data-testid="search-input" />
        <kbd>⌕</kbd>
      </label>
    </section>
  )
}
