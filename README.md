# CineMax

CineMax — адаптивное приложение кинотеатра: каталог и карточки фильмов, сеансы, выбор мест, корзина, закуски, оформление заказа и панель администратора. Каталог и расписание загружаются из Firebase Cloud Firestore, вход пользователей выполняет Firebase Authentication; корзина сохраняется в localStorage, а новые заказы отправляются в Telegram.

## Стек

- React 18, Vite, JavaScript
- React Router для прямых маршрутов
- Firebase Authentication и Cloud Firestore
- React Context API для синхронизируемых пользовательских данных
- CSS и lucide-react

## Страницы и адреса

| Адрес | Назначение |
| --- | --- |
| `/` | Главная: карусель, поиск, категории, фильмы и промо-блок |
| `/movies`, `/catalog` | Каталог с поиском и фильтрами |
| `/movies/:movieId`, `/product/:movieId` | Информация о фильме и доступные сеансы |
| `/booking/:movieId` | Выбор сеанса и мест; занятость загружается из Firestore |
| `/cart`, `/checkout` | Корзина и демо-оформление заказа |
| `/favorites` | Избранные фильмы текущего пользователя |
| `/login`, `/register` | Вход и регистрация через Firebase Authentication |
| `/profile` | Профиль и история заказов |
| `/admin`, `/admin/overview` | Обзор панели |
| `/admin/movies`, `/admin/products` | Добавление, редактирование и удаление фильмов |
| `/admin/sessions` | Управление расписанием сеансов |
| `/admin/snacks` | Управление позициями кинобара |
| `/admin/orders`, `/admin/transactions` | Последние заказы |
| `/admin/reports`, `/admin/analytics`, `/admin/settings` | Разделы панели |

Неизвестные адреса показывают страницу 404. SPA fallback для Netlify настроен в `netlify.toml`; для Cloudflare Workers он задан как `single-page-application` при публикации assets.

## Возможности

- Firebase Authentication: email/пароль и Google (Google-провайдер нужно включить отдельно)
- Firestore-подписки на фильмы, сеансы, занятые места и снеки
- Администратор управляет фильмами, расписанием и снеками из панели; изменения сразу появляются в публичных страницах
- Корзина билетов и снеков хранится локально в браузере и не требует записи в Firestore
- При оформлении backend отправляет детали заказа в Telegram; новые заказы не сохраняются в коллекцию Firestore `orders`
- Доступность мест читается из Firestore, но локальный выбор не создаёт общей блокировки между пользователями
- Избранное синхронизируется с Firebase Authentication; история и аналитика показывают только заказы, ранее сохранённые в Firestore
- Переключение видимости пароля, языков и темы; адаптивная навигация

Демо-оплата не выполняет реальные списания и не сохраняет реквизиты карты. Для реальных платежей подключите платёжный backend; не проводите списание из клиентского приложения.

## Настройка Firebase

1. Создайте проект Firebase и Web App.
2. В Firebase Console включите **Authentication → Sign-in method → Email/Password**. При необходимости отдельно включите Google.
3. Создайте базу **Firestore Database** в проекте.
4. Скопируйте `.env.example` в `.env` и добавьте конфигурационные значения Web App.
5. Опубликуйте правила из `firestore.rules`: через Firebase Console → Firestore → Rules либо командой `npx firebase-tools deploy --only firestore:rules` (после `firebase login`). `firebase.json` и `.firebaserc` уже указывают файл правил и проект.
6. Зарегистрируйте отдельный тестовый аккаунт администратора через `/register`.
7. В Authentication откройте созданного пользователя, скопируйте его UID. В Firestore вручную создайте документ `admins/{UID}` (например, без полей). Это назначит пользователя администратором. Документы `admins` нельзя создавать из приложения.
8. Войдите этим аккаунтом, добавьте фильмы в `/admin/movies`, затем расписание в `/admin/sessions` и снеки в `/admin/snacks`.

Коллекции Firestore: `movies`, `sessions` (с подколлекцией `seats`), `snacks`, `admins` и `users/{uid}/favorites`. При пустых `movies` и `sessions` приложение отображает пустые состояния, а администратор может добавить записи из панели.

## Запуск

```bash
npm install
npm start
```

`npm start` запускает frontend и Telegram API одновременно. Остановить оба процесса можно `Ctrl+C`. Для production-сборки запустите `npm run build`.

Для production разместите содержимое сборки Vite на хостинге, поддерживающем SPA fallback. Для Netlify используется `netlify.toml`; для Cloudflare Workers не добавляйте правило `/* /index.html 200` в `_redirects`, так как SPA fallback уже включён в конфигурации assets.

## Telegram-уведомления

Telegram работает через Node.js API и не использует Firebase Functions. Для локального запуска добавьте в корневой `.env` `TELEGRAM_BOT_TOKEN` (или существующее имя `TELEGLAM_TOKEN`) и `TELEGRAM_CHAT_ID`, затем выполните `npm start`. После успешного оформления заказа API отправит уведомление боту.

Для production разместите Node.js backend отдельно от статического сайта, задайте ему `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` и `TELEGRAM_ALLOWED_ORIGIN` (точный адрес сайта). Для frontend укажите `VITE_API_URL` с адресом backend и пересоберите приложение. Не добавляйте токен в переменные `VITE_*`.

## Переменные окружения

| Имя | Назначение |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | Приватный токен Telegram-бота для Node.js backend |
| `TELEGLAM_TOKEN` | Поддержка прежнего написания переменной токена |
| `TELEGRAM_CHAT_ID` | Чат, в который отправлять уведомления |
| `TELEGRAM_ALLOWED_ORIGIN` | Разрешённый origin сайта для production backend |
| `VITE_API_URL` | Базовый URL Node.js backend; пустое значение использует Vite proxy локально |
| `VITE_FIREBASE_API_KEY` | Публичный ключ Firebase Web App |
| `VITE_FIREBASE_AUTH_DOMAIN` | Домен Firebase Authentication |
| `VITE_FIREBASE_PROJECT_ID` | Идентификатор проекта Firebase |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase Storage bucket (необходим, если будет подключено хранилище файлов) |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Sender ID Firebase |
| `VITE_FIREBASE_APP_ID` | Идентификатор Firebase Web App |
| `VITE_FIREBASE_MEASUREMENT_ID` | Firebase Analytics; необязательная настройка |

Все `VITE_*` значения попадают в клиентскую сборку. Не помещайте туда пароли, приватные ключи или другие секреты. Firebase Web API key является публичной настройкой клиента; ограничьте его по HTTP referrer в Google Cloud Console. `.env` уже добавлен в `.gitignore`; не публикуйте его.

## Тестовые аккаунты

Личные учётные данные не добавлены. Создайте отдельные аккаунты в Firebase Authentication и укажите их в форме проверки:

- Пользователь: логин `________________`, пароль `________________`
- Администратор: логин `________________`, пароль `________________` (UID аккаунта должен иметь документ `admins/{UID}` в Firestore)

Не используйте личные пароли. Вставьте ссылку на сайт в поле **Website** блока **About** репозитория и укажите тестовые аккаунты user и admin в форме проверки.
