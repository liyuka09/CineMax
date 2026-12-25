export const titleFor = (movie, language) => movie?.title?.[language] || movie?.title?.ru || ''

const genreAliases = {
  фантастика: 'Фантастика',
  'sci-fi': 'Фантастика',
  'science fiction': 'Фантастика',
  'научная фантастика': 'Фантастика',
  драма: 'Драма',
  drama: 'Драма',
  комедия: 'Комедия',
  comedy: 'Комедия',
  приключения: 'Приключения',
  adventure: 'Приключения',
  мультфильм: 'Мультфильм',
  мультфильмы: 'Мультфильм',
  animation: 'Мультфильм',
  animated: 'Мультфильм',
  боевик: 'Боевик',
  action: 'Боевик',
  экшн: 'Боевик',
}

const normalizeGenreName = (genre) => {
  const name = String(genre || '').trim()
  if (!name) return ''
  return genreAliases[name.toLowerCase()] || name
}

export const normalizeGenres = (value) => {
  const rawGenres = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(/[,;|/]+/)
      : []

  return [...new Set(rawGenres
    .flatMap((genre) => typeof genre === 'string' ? genre.split(/[,;|/]+/) : [])
    .map(normalizeGenreName)
    .filter(Boolean))]
}

export const genresForMovie = (movie) => normalizeGenres(movie?.genre)

export const movieMatchesGenre = (movie, genre) => {
  if (!genre) return true
  const target = normalizeGenreName(genre)
  return genresForMovie(movie).some((item) => item === target)
}
