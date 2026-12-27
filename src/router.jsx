import { useRoutes } from 'react-router-dom'

export default function AppRouter({ pages }) {
  return useRoutes([
    { path: '/', element: pages.home },
    { path: '/booking/:movieId', element: pages.booking },
    { path: '/movies', element: pages.catalog },
    { path: '/catalog', element: pages.catalog },
    { path: '/sessions', element: pages.sessions },
    { path: '/movies/:movieId', element: pages.movieDetails },
    { path: '/product/:movieId', element: pages.movieDetails },
    { path: '/cart', element: pages.cart },
    { path: '/checkout', element: pages.cart },
    { path: '/favorites', element: pages.favorites },
    { path: '/login', element: pages.login },
    { path: '/register', element: pages.register },
    { path: '/profile', element: pages.profile },
    { path: '/admin', element: pages.admin },
    { path: '/admin/overview', element: pages.admin },
    { path: '/admin/movies', element: pages.admin },
    { path: '/admin/snacks', element: pages.admin },
    { path: '/admin/sessions', element: pages.admin },
    { path: '/admin/halls', element: pages.admin },
    { path: '/admin/products', element: pages.admin },
    { path: '/admin/orders', element: pages.admin },
    { path: '/admin/transactions', element: pages.admin },
    { path: '/admin/reports', element: pages.admin },
    { path: '/admin/analytics', element: pages.admin },
    { path: '/admin/settings', element: pages.admin },
    { path: '*', element: pages.notFound },
  ])
}
