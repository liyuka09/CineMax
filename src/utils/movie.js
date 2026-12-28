import { movieDescriptions } from './movieDescriptions.js'
import { movieTitles } from './movieTitles.js'

export const titleFor = (movie, language) => {
  const storedTitle = typeof movie?.title === 'string'
    ? { ru: movie.title }
    : movie?.title && typeof movie.title === 'object'
      ? movie.title
      : {}
  const builtinTitle = movieTitles[movie?.id]
  const savedTranslations = ['ru', 'kg', 'en']
    .map((key) => String(storedTitle[key] || '').trim().toLocaleLowerCase())
    .filter(Boolean)
  const hasDistinctTranslations = new Set(savedTranslations).size > 1

  if (hasDistinctTranslations) {
    return String(storedTitle[language] || builtinTitle?.[language] || storedTitle.ru || '').trim()
  }

  return String(builtinTitle?.[language] || storedTitle[language] || storedTitle.ru || storedTitle.en || storedTitle.kg || '').trim()
}

export const descriptionFor = (movie, language) => {
  const description = movie?.description
  if (description && typeof description === 'object' && description[language]) {
    return description[language]
  }

  const builtInDescription = movieDescriptions[movie?.id]?.[language]
  if (builtInDescription) return builtInDescription

  if (typeof description === 'string') return description
  if (!description || typeof description !== 'object') return ''
  return description.ru || description.en || description.kg || ''
}

const genreAliases = {
  фантастика: 'Фантастика',
  fantasy: 'Фантастика',
  fantastic: 'Фантастика',
  fantezi: 'Фантастика',
  'sci-fi': 'Фантастика',
  'science fiction': 'Фантастика',
  'научная фантастика': 'Фантастика',
  'sci-fi action': ['Фантастика', 'Боевик'],
  'science fiction action': ['Фантастика', 'Боевик'],
  драма: 'Драма',
  drama: 'Драма',
  melodrama: 'Мелодрама',
  комедия: 'Комедия',
  comedy: 'Комедия',
  приключения: 'Приключения',
  adventure: 'Приключения',
  adventures: 'Приключения',
  мультфильм: 'Мультфильм',
  мультфильмы: 'Мультфильм',
  animation: 'Мультфильм',
  animated: 'Мультфильм',
  боевик: 'Боевик',
  action: 'Боевик',
  экшн: 'Боевик',
  family: 'Семейное',
  'kids & family': 'Семейное',
  'семейное': 'Семейное',
  horror: 'Ужасы',
  horrors: 'Ужасы',
  ужасы: 'Ужасы',
  musical: 'Мюзикл',
  musicals: 'Мюзикл',
  мюзикл: 'Мюзикл',
  crime: 'Криминал',
  mystery: 'Детектив',
  'superhero film': 'Фильм о супергероях',
  thriller: 'Триллер',
}

const genreTranslations = {
  'Фантастика': { kg: 'Фантастика', en: 'Sci-fi' },
  'Драма': { kg: 'Драма', en: 'Drama' },
  'Мелодрама': { kg: 'Мелодрама', en: 'Melodrama' },
  'Комедия': { kg: 'Комедия', en: 'Comedy' },
  'Приключения': { kg: 'Укмуштуу окуялар', en: 'Adventure' },
  'Мультфильм': { kg: 'Мультфильм', en: 'Animation' },
  'Боевик': { kg: 'Экшн', en: 'Action' },
  'Семейное': { kg: 'Үй-бүлөлүк', en: 'Family' },
  'Ужасы': { kg: 'Коркунучтуу', en: 'Horror' },
  'Мюзикл': { kg: 'Мюзикл', en: 'Musical' },
  'Криминал': { kg: 'Криминал', en: 'Crime' },
  'Детектив': { kg: 'Детектив', en: 'Mystery' },
  'Фильм о супергероях': { kg: 'Супербаатырлар жөнүндө фильм', en: 'Superhero' },
  'Триллер': { kg: 'Триллер', en: 'Thriller' },
}

const normalizeGenreName = (genre) => {
  const name = String(genre || '').trim()
  if (!name) return ''
  const key = name.toLowerCase().replace(/[‐‑‒–—]/g, '-').replace(/\s+/g, ' ')
  return genreAliases[key] || name
}

export const normalizeGenres = (value) => {
  const rawGenres = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(/[,;|/]+/)
      : []

  return [...new Set(rawGenres
    .flatMap((genre) => typeof genre === 'string' ? genre.split(/[,;|/]+/) : [])
    .flatMap((genre) => {
      const normalized = normalizeGenreName(genre)
      return Array.isArray(normalized) ? normalized : [normalized]
    })
    .filter(Boolean))]
}

export const genresForMovie = (movie) => normalizeGenres(movie?.genre)

export const genreLabel = (genre, language) => {
  const normalized = normalizeGenreName(genre)
  return genreTranslations[normalized]?.[language] || normalized
}

export const movieMatchesGenre = (movie, genre) => {
  if (!genre) return true
  const target = normalizeGenreName(genre)
  return genresForMovie(movie).some((item) => item === target)
}
