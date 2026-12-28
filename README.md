# CineMax

CineMax — адаптивное приложение кинотеатра: каталог и карточки фильмов, сеансы, выбор мест, корзина, закуски, оформление заказа и панель администратора. Каталог и расписание загружаются из Firebase Cloud Firestore, вход пользователей выполняет Firebase Authentication; корзина сохраняется в localStorage, а заказы записываются в Firestore и отправляются в Telegram.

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

- Firebase Authentication: email/пароль и вход через Google с выбором аккаунта
- Firestore-подписки на фильмы, сеансы, занятые места и снеки
- Администратор управляет фильмами, расписанием и снеками из панели; изменения сразу появляются в публичных страницах
- На странице сеанса доступны все снеки из Firestore; иконки автоматически определяются по названию, а администратор может выбрать их вручную
- Корзина билетов и снеков хранится локально в браузере и не требует записи в Firestore
- Названия и описания фильмов поддерживают переводы `ru`, `kg` и `en`: локализации текущего каталога встроены в приложение, а при добавлении или редактировании фильма администратор указывает название на всех трёх языках
- Оформление заказа требует входа в аккаунт; заказ сохраняется в Firestore с клиентом, контактами, билетами, снеками, суммой и серверным временем, затем отправляется уведомление в Telegram
- Доступность мест читается из Firestore, но локальный выбор не создаёт общей блокировки между пользователями
- Избранное синхронизируется с Firebase Authentication; история и аналитика показывают только заказы, ранее сохранённые в Firestore
- Переключение видимости пароля, языков и темы; адаптивная навигация

Демо-оплата не выполняет реальные списания и не сохраняет реквизиты карты. Для реальных платежей подключите платёжный backend; не проводите списание из клиентского приложения.

## Настройка Firebase

1. Создайте проект Firebase и Web App.
2. В Firebase Console включите **Authentication → Sign-in method → Email/Password** и **Google**. В **Authentication → Settings → Authorized domains** добавьте production-домен сайта; для локальной разработки используйте `localhost`.
3. Создайте базу **Firestore Database** в проекте.
4. Скопируйте `.env.example` в `.env` и добавьте конфигурационные значения Web App.
5. Опубликуйте правила из `firestore.rules`: через Firebase Console → Firestore → Rules либо командой `npx firebase-tools deploy --only firestore:rules` (после `firebase login`). `firebase.json` и `.firebaserc` уже указывают файл правил и проект.
6. Зарегистрируйте отдельный тестовый аккаунт администратора через `/register`.
7. В Authentication откройте созданного пользователя, скопируйте его UID. В Firestore вручную создайте документ `admins/{UID}` (например, без полей). Это назначит пользователя администратором. Документы `admins` нельзя создавать из приложения.
8. Войдите этим аккаунтом, добавьте фильмы в `/admin/movies`, залы в `/admin/halls`, затем расписание в `/admin/sessions` и снеки в `/admin/snacks`.

Коллекции Firestore: `movies`, `sessions` (с подколлекцией `seats`), `halls`, `snacks`, `orders`, `admins` и `users/{uid}/favorites`. Заказы создаются только вошедшими пользователями; пользователь видит свои заказы, администратор — все. Правила `firestore.rules` проверяют владельца и форму нового заказа. Старые уведомления из Telegram не импортируются автоматически. При пустых `movies`, `halls` и `sessions` приложение отображает пустые состояния, а администратор может добавить записи из панели. В расписании отображаются только сохранённые сеансы; перед записью проверяется пересечение времени в одном зале с учётом длительности фильма. Старые сеансы без `hallId` также учитываются по названию зала.

## Запуск

```bash
npm install
npm start
```

`npm start` запускает frontend и Node.js API одновременно. Если API уже запущен в отдельном терминале командой `npm run server`, используйте `npm run dev`, чтобы запустить только frontend и не занимать порт API повторно. Оставьте нужные терминалы открытыми; остановить процессы можно `Ctrl+C`. Для production-сборки запустите `npm run build`.

Для production разместите содержимое сборки Vite на хостинге, поддерживающем SPA fallback. Для Netlify используется `netlify.toml`. Cloudflare Workers настроен в `wrangler.jsonc`: Worker обрабатывает Telegram и совместимый API чата, а статические запросы передаёт в binding `ASSETS`.

## ИИ-чат и Firebase

Виджет чата вызывает Firebase Callable Function `chatWithGemini` в регионе `us-central1`. Функция использует официальный Google Gen AI SDK и API взаимодействий `ai.interactions.create()`; ключ Gemini хранится только как Firebase Secret и не попадает в браузер. В Gemini передаются последние сообщения беседы и ограниченный список фильмов/сеансов из каталога. Не вводите в чат личные и платёжные сведения.

Для настройки установите Firebase CLI, выполните `firebase login` и выберите проект `cinemax-d823e` (или укажите свой через `.firebaserc`). Подключите план Firebase Blaze, если он требуется для Cloud Functions и вызовов Gemini. Задайте API-ключ из Google AI Studio как секрет и опубликуйте функцию:

```bash
firebase functions:secrets:set GEMINI_API_KEY
firebase deploy --only functions
```

Функция по умолчанию использует модель `gemini-2.5-flash`; при необходимости измените `GEMINI_MODEL` в `functions/index.js` на доступную вашему Gemini API модель. Для локального запуска чата используйте Firebase Functions Emulator: создайте в корне проекта файл `.secret.local` с `GEMINI_API_KEY=...`, задайте `VITE_USE_FUNCTIONS_EMULATOR=true` в `.env`, запустите `firebase emulators:start --only functions` и frontend через `npm run dev`. Эмулятор должен работать в стандартном порту `5001`; `.secret.local` исключён из Git.

Старый маршрут `/api/chat` в Node.js API и Cloudflare Worker остаётся для совместимости, но чат в приложении теперь использует Firebase Function. Если модель `gemini-4-hydrogen` недоступна для вашего ключа, укажите в `functions/index.js` другую модель, поддерживающую Interactions API.

`wrangler.jsonc` задаёт Worker entrypoint `worker/index.js`, каталог assets `./dist`, binding `ASSETS` и SPA fallback. Маршруты `/api/chat` и `/api/telegram/order` обрабатываются Worker; остальные запросы проксируются через `env.ASSETS.fetch(request)`.

В Cloudflare **Build variables** добавьте значения `VITE_FIREBASE_*`, используемые Vite во время сборки. Это build-time переменные; значения `VITE_*` встраиваются в клиентский bundle. Оставьте `VITE_API_URL` пустым, чтобы production frontend вызывал API этого же Worker.

Оформление заказа не принимает оплату банковской картой и не списывает деньги. Сначала заказ сохраняется в Firestore, затем backend отправляет уведомление в Telegram; если Telegram недоступен, сохранённый заказ всё равно появится в админ-панели, а покупатель увидит предупреждение. Для Cloudflare Worker в **Settings → Variables and Secrets** задайте `TELEGRAM_CHAT_ID` как runtime variable и `TELEGRAM_TOKEN` как runtime secret. Worker также поддерживает `TELEGRAM_BOT_TOKEN` для совместимости. Не добавляйте токены или AI-ключ под именем `VITE_*`. Файл `.dev.vars` игнорируется Git.

Cloudflare Builds могут оставить build command `npm run build` и deploy command `npx wrangler deploy`. Локально `npm run deploy` выполняет обе команды; `npm run preview:worker` запускает Wrangler preview. Для обычной разработки `npm start` по-прежнему запускает Vite и Node.js Telegram API.

## Переменные окружения

| Имя | Назначение |
| --- | --- |
| `TELEGRAM_TOKEN` | Приватный токен Telegram для Worker и Node.js backend |
| `TELEGRAM_BOT_TOKEN` | Устаревшее имя токена, поддерживается для совместимости |
| `TELEGLAM_TOKEN` | Устаревшее имя с опечаткой, поддерживается только локальным Node.js backend |
| `TELEGRAM_CHAT_ID` | Чат, в который отправлять уведомления |
| `TELEGRAM_ALLOWED_ORIGIN` | Разрешённый origin для локального Node.js backend |
| `AI_API_URL` | Полный HTTPS URL OpenAI-совместимого endpoint `/chat/completions` |
| `AI_API_KEY` | Секретный API-ключ AI-провайдера; только серверная переменная |
| `AI_MODEL` | Имя модели AI-провайдера |
| `GEMINI_API_KEY` | Секрет Google Gemini для Firebase Function; задаётся через `firebase functions:secrets:set` |
| `VITE_API_URL` | Базовый URL API; пустое значение использует Vite proxy локально и same-origin Worker в production |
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
