import { useState } from 'react'
import { useLanguage } from '../contexts'
import CategoryGrid from '../components/home/CategoryGrid'
import HeroCarousel from '../components/home/HeroCarousel'
import HomeSearch from '../components/home/HomeSearch'
import MovieRail from '../components/home/MovieRail'
import PromoBlock from '../components/home/PromoBlock'
import { useMovies } from '../hooks/useFirestoreData'

export default function HomePage() {
  const { language } = useLanguage()
  const { movies, loading } = useMovies()
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('')

  return (
    <main className="home-page page-shell">
      <HeroCarousel movies={movies} loading={loading} />
      <HomeSearch language={language} value={query} onChange={setQuery} />
      <CategoryGrid movies={movies} language={language} activeCategory={activeCategory} onSelect={setActiveCategory} loading={loading} />
      <MovieRail movies={movies} language={language} query={query} activeCategory={activeCategory} onClearCategory={() => setActiveCategory('')} loading={loading} />
      <PromoBlock movies={movies} language={language} loading={loading} />
    </main>
  )
}
