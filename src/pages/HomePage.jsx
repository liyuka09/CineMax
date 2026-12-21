import { useState } from 'react'
import { useLanguage } from '../contexts'
import CategoryGrid from '../components/home/CategoryGrid'
import HeroCarousel from '../components/home/HeroCarousel'
import HomeSearch from '../components/home/HomeSearch'
import MovieRail from '../components/home/MovieRail'
import PromoBlock from '../components/home/PromoBlock'

export default function HomePage() {
  const { language } = useLanguage()
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('')

  return (
    <main className="home-page page-shell">
      <HeroCarousel />
      <HomeSearch language={language} value={query} onChange={setQuery} />
      <CategoryGrid language={language} activeCategory={activeCategory} onSelect={setActiveCategory} />
      <MovieRail language={language} query={query} activeCategory={activeCategory} onClearCategory={() => setActiveCategory('')} />
      <PromoBlock language={language} />
    </main>
  )
}
