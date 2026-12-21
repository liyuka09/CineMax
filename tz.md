ТЕХНИЧЕСКОЕ ЗАДАНИЕ (ТЗ)
Проект: Веб-приложение онлайн-кинотеатра и бронирования билетов
1. Технологический стек и архитектура
Библиотека UI: React 18+ (функциональные компоненты, хуки useState, useEffect, useContext, useMemo, useReducer).

Управление состоянием (вместо Redux): React Context API + localStorage (AuthContext, CartContext, ThemeContext, LanguageContext, FavoritesContext).

Маршрутизация: react-router-dom v6+ (публичные, защищенные и ролевые маршруты).

Стилизация: Чистый CSS (CSS Modules или BEM + CSS-переменные var(--bg-color) для переключения темы «День/Ночь»). Никаких UI-фреймворков — вся сетка на Flexbox и CSS Grid.

Бэкенд / API: MockAPI.io или JSON-Server (развернутый на Render/Railway) + Firebase Auth (для JWT и Google OAuth) + Cloudinary (загрузка постеров).

Дополнительные библиотеки: recharts (графики для админки), lucide-react или react-icons (иконки).

Деплой: Vercel (с настройкой vercel.json для корректной работы React Router при перезагрузке страниц).

2. Структура маршрутов (React Router)
Путь (URL)	Страница	Доступ	Описание
/	HomePage	Все	Баннер-слайдер премьер, «Сегодня в кино», «Скоро на экранах»
/movies	CatalogPage	Все	Полная афиша с поиском, фильтрами, сортировкой и пагинацией
/movies/:id	MovieDetailsPage	Все	Описание фильма, трейлер, рейтинг, отзывы, расписание сеансов
/booking/:sessionId	BookingPage	Все / Auth	Интерактивная схема зала, выбор мест и комбо-наборов
/cart	CartPage	Все	Корзина выбранных билетов/еды и форма оформления заказа
/favorites	FavoritesPage	Все	Список сохраненных фильмов
/login	LoginPage	Гости	Вход по Email/Password или через Google
/register	RegisterPage	Гости	Регистрация нового пользователя
/profile	ProfilePage	PrivateRoute	Профиль пользователя, история заказов и QR-билеты
/admin	AdminDashboard	RoleRoute (admin)	Статистика продаж (recharts), CRUD фильмов, управление заказами
*	NotFoundPage	Все	Страница 404 с кнопкой возврата на главную
3. База данных (Структура сущностей в API)
movies (Фильмы):

id, title_ru, title_kg, title_en, description_ru, description_kg, description_en, posterUrl, bannerUrl, trailerUrl, genre (массив), duration (мин), ageLimit (6+, 12+, 16+, 18+), rating (число), releaseYear, price (базовая цена билета).

sessions (Сеансы и залы):

id, movieId, hallName (Зал 1 IMAX, Зал 2 VIP), date, time, occupiedSeats (массив строк, например: ["1-4", "1-5", "3-8"]).

snacks (Бар кинотеатра — доп. товары в корзину):

id, name_ru, name_kg, name_en, price, image, category (popcorn, drinks, combo).

reviews (Отзывы):

id, movieId, userId, userName, rating (1–5), comment, createdAt.

orders (Заказы):

id, userId, customerName, customerPhone, items (билеты + еда), totalPrice, status (paid), createdAt.

users (Пользователи):

id, name, email, password (или token), role ("user" | "admin"), avatar.

4. Детальные функциональные требования (Критерии ОКУРМЕН)
4.1. Обязательный базовый функционал
Мультиязычность (KG / RU / EN) без сторонних тяжелых библиотек (или через i18n):

Создается файл translations.js со словарем для 3 языков и хук useTranslation() через LanguageContext. Переключатель в Header мгновенно меняет язык интерфейса и подтягивает нужное поле фильма (title_kg / title_ru / title_en).

Тема «День / Ночь»:

В index.css задаются CSS-переменные для [data-theme="dark"] (темно-синий/графитовый кинотеатральный стиль) и [data-theme="light"]. Выбор сохраняется в localStorage.

Адаптивный дизайн и Бургер-меню:

Адаптация под Desktop (1200px+), Tablet (768px) и Mobile (360px–480px) с помощью @media запросов. На экранах < 768px навигация сворачивается в выезжающее боковое бургер-меню (BurgerMenu.jsx).

Поиск и фильтрация + Пагинация:

Поиск по названию фильма в реальном времени (с debounce).

Фильтрация по жанрам (Боевик, Комедия, Фантастика, Драма, Мультфильмы), возрастному рейтингу и сортировка по рейтингу/цене.

Клиентская или серверная пагинация (по 8 карточек на страницу).

Бронирование мест в зале (BookingPage):

Отрисовка экрана кинотеатра (CSS-дуга с эффектом свечения) и сетки кресел (например, 8 рядов по 10 мест).

3 состояния кресла в CSS: .seat-free (свободно), .seat-selected (выбрано сейчас — подсвечивается акцентным цветом), .seat-occupied (занято из API — disabled).

Возможность добавить попкорн/напитки к заказу.

Корзина (CartContext) и Оформление заказа:

Отображение выбранных билетов (фильм, ряд, место, время) и снеков, подсчет итоговой суммы, удаление позиций, изменение количества еды.

Модальное окно/форма оплаты (валидация номера карты, имени, телефона — демо-оплата).

После оплаты: отправка заказа в API (POST /orders), обновление занятых мест в сеансе (PUT /sessions/:id), очистка корзины и генерация электронного билета.

Избранное (FavoritesContext):

Кнопка «Сердечко» на карточке и странице фильма. Счетчик избранного в шапке сайта.

Отзывы и рейтинг:

На странице фильма авторизованный пользователь может поставить оценку (1–5 звезд) и оставить текстовый отзыв (POST /reviews). Средний рейтинг пересчитывается автоматически.

4.2. Продвинутый функционал (на 10 баллов)
Авторизация (JWT / Firebase) + Google OAuth + Защищенные роуты:

Регистрация и логин с сохранением токена/сессии. Кнопка «Войти через Google».

Компонент <PrivateRoute> перенаправляет неавторизованных на /login.

Компонент <RoleRoute role="admin"> пускает в админку только пользователей с ролью admin.

Админ-панель (Полный CRUD + Графики + Загрузка фото):

Dashboard: График продаж билетов по дням недели и популярности жанров на библиотеке recharts.

Управление фильмами: Создание нового фильма, редактирование существующего, удаление.

Cloudinary Upload: Загрузка файла постера с компьютера прямо в форме добавления фильма с предпросмотром картинки.

UX-улучшения:

Skeleton UI: Анимированные CSS-заглушки (@keyframes shimmer) на месте карточек фильмов во время загрузки данных с API.

Error Boundary: Классовый компонент-обертка, перехватывающий ошибки рендера и показывающий аккуратный экран «Что-то пошло не так. Обновить страницу».

4.3. Бонусные интеграции (дополнительные баллы)
Уведомление в Telegram-бот:

При успешной оплате билетов отправляется fetch запрос на Telegram Bot API: менеджеру/админу в чат мгновенно приходит чек со списком мест и суммой.

Онлайн-помощник (ChatBot-виджет):

Плавающая кнопка в правом нижнем углу: мини-чат с быстрыми вопросами («Где находится кинотеатр?», «Какие скидки студентам?», «Как вернуть билет?»).

5. Список компонентов (38 компонентов — с запасом под требование 30–40)
Разбей папку src/components следующим образом, чтобы каждый файл был компактным (50–150 строк) и легко читался на защите:

Общие UI-компоненты (src/components/ui/ — 11 шт.):
Button.jsx, Input.jsx, Modal.jsx, SkeletonCard.jsx, ThemeToggle.jsx, LangSwitcher.jsx, Pagination.jsx, RatingStars.jsx, ErrorBoundary.jsx, Badge.jsx, ToastNotification.jsx.

Каркас и навигация (src/components/layout/ — 6 шт.):
Header.jsx, Footer.jsx, BurgerMenu.jsx, PrivateRoute.jsx, RoleRoute.jsx, ChatBotWidget.jsx.

Фильмы и афиша (src/components/movies/ — 9 шт.):
HeroSlider.jsx, MovieCard.jsx, MovieGrid.jsx, MovieFilters.jsx, SearchBar.jsx, TrailerModal.jsx, FavoriteButton.jsx, ReviewForm.jsx, ReviewList.jsx.

Бронирование и корзина (src/components/booking/ — 7 шт.):
SessionSelector.jsx, CinemaScreen.jsx, SeatGrid.jsx, SeatItem.jsx, SnackCard.jsx, CartItem.jsx, CheckoutForm.jsx.

Админ-панель (src/components/admin/ — 5 шт.):
AdminStats.jsx, AdminMovieTable.jsx, MovieFormModal.jsx, AdminOrderTable.jsx, CloudinaryUpload.jsx.

(Плюс 11 компонентов страниц в src/pages/ = итого 49 компонентов).

6. Организация CSS (без UI-библиотек)
Directory tree

Tree

Код

src/

Copy path

styles/

Copy path

variables.css
Цвета для светлой и темной темы, шрифты, отступы

Copy path

reset.css
Сброс стандартных стилей браузера

Copy path

animations.css
@keyframes для Skeleton загрузки, модалок и плавных переходов

Copy path

components/

Copy path

movies/

Copy path

MovieCard.jsx

Copy path

MovieCard.module.css
Изолированные стили для каждого компонента

Copy path
7. Чек-лист перед сдачей на Vercel
[ ] В корне проекта создан файл vercel.json с правилом { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }, чтобы при обновлении /movies/1 не вылетала 404 ошибка Vercel.

[ ] Все ключи (Telegram Bot Token, Cloudinary Cloud Name, Firebase Config) вынесены в .env и добавлены в настройки Environment Variables на Vercel.

[ ] Проверена работа всех 3 языков (KG, RU, EN) и обеих тем (День, Ночь) на мобильном разрешении 375px.

[ ] Подготовлена речь на английском языке на 4–5 минут (демонстрация юзер-флоу: выбор фильма -> бронь места -> оплата -> уведомление в Telegram -> вход в админку -> добавление фильма).

