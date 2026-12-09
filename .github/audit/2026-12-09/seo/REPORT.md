# Аудит «страница снаружи»: 14 продуктов BX-SHEF (SEO, GEO, превью, README)

> Last reviewed: 2026-12-09

Проверка от 2026-12-09: 46 страниц, 14 сайтов, 22 картинки превью (все просмотрены), README из `origin/main` (fetch прошёл у всех 14 клонов). Ничего не менялось.

## Заключение
Критичных закрытий от индексации нет: все 14 продуктов открыты, `lang=ru`, http → https по 301, robots.txt и sitemap.xml есть везде. Три сайта библиотек в хорошем состоянии; b24-icons не отдаёт превью вовсе. Основные дефекты — в демо-шаблонах: Calendar (sitemap и canonical), три Vue-демо (ложные 200 вместо 404), отсутствие значка в пяти демо, устаревшие описания репозиториев на GitHub.

## Сводка (+ ок, D дефект, − нет, ? не проверено)
| Продукт | title/desc | canonical | H1 | OG-теги | OG-картинка | sitemap | 404 | llms / full | JSON-LD | значок | README | GitHub |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| b24-ui | + | + | D | D | + | + | + | + / + | + | + | + | + |
| b24-js-sdk | + | + | + | + | + | + | + | + / + | + | D | + | + |
| b24-icons | + | + | + | D | − | + | + | + / + | − | D | + | D |
| starter | + | + | + | + | + | + | + | + / − | + | D | D | D |
| starter-vue | + | + | + | + | + | + | D | D / D | + | D | D | D |
| dashboard | D | D | + | + | D | + | + | + / − | + | D | D | D |
| dashboard-vue | D | D | + | D | D | + | D | D / D | + | D | D | D |
| docs | + | + | + | + | + | + | + | + / + | + | D | D | D |
| landing | + | + | + | + | D | + | + | + / − | + | D | D | + |
| saas | D | + | + | + | D | + | + | + / − | + | D | D | D |
| chat | + | + | + | + | D | + | + | + / − | + | D | D | D |
| chat-vue | + | + | + | + | D | + | D | + / D | + | D | D | D |
| calendar | D | − | + | D | D | D | + | + / − | + | D | D | D |
| editor | + | + | D | + | D | + | + | + / − | + | D | D | D |

`twitter:card=summary_large_image` есть везде, кроме b24-icons. `theme-color` есть только у starter-vue, saas, chat, calendar. Полная матрица с примечаниями — `data/matrix.json` (193 ок, 65 дефектов, 22 «нет», 14 «не проверено» — всё это www).

## Дефекты P1
1. **Calendar: sitemap ведёт на 404 и редирект, canonical нет.** `https://calendar.templates.bx-shef.by/sitemap.xml`: из 6 адресов `/` отдаёт 302 на `/month/2026-12-09`, `/list/2026-12-08` отдаёт 404; даты в файле зашиты. У страниц нет `link rel=canonical` и `og:url`, title и description одинаковы, а `/day/2031-01-01` отдаёт 200 — пространство адресов бесконечно.
   - Первопричина: статичный `public/sitemap.xml`; в `app/pages/[view]/[date].vue:33` видов четыре, `list` нет; `app/pages/index.vue:2` делает 302; в `app/app.vue` нет canonical.
   - Репозиторий: b24-ui-template-calendar.
   - Готово, когда все адреса sitemap отдают 200, canonical указывает на себя, а даты вне разумного окна несут `noindex` или canonical на текущий вид.
2. **Vue-демо отдают 200 на несуществующий адрес.** starter-vue, dashboard-vue, chat-vue: `/__seo-audit-missing-x9z/` → 200 с canonical на главную. `/llms-full.txt` там же → 200 `text/html`; `/favicon.ico` у dashboard-vue и chat-vue → HTML.
   - Первопричина: `b24-ui/deploy/templates/Dockerfile:27` — `try_files $uri $uri/ /index.html` для любых путей. У chat-vue сервер Nitro, место отката не найдено.
   - Репозиторий: b24-ui (deploy/templates), b24-ui-template-chat-vue.
   - Готово, когда неизвестный путь и отсутствующий файл отдают 404.
3. **dashboard-vue: внутренние страницы в исходном HTML — копия главной.** `/inbox`, `/customers`, `/settings` и ещё 3 адреса sitemap отдают title «Заказы мебельной мастерской · Контур мебели», canonical и `og:url` = `https://dashboard-vue.templates.bx-shef.by/`. Скрипт правит это только в браузере.
   - Первопричина: статичный `index.html:18-19`, правка в `src/main.ts:66-75`.
   - Репозиторий: b24-ui-template-dashboard-vue.
   - Готово, когда без JS у каждого адреса sitemap свой canonical, либо в sitemap остаётся только `/`.
4. **Пять демо без значка сайта.** dashboard, chat, editor: `/favicon.ico` → 200 `image/x-icon`, 78 байт текста `data:image/gif;base64,…`. dashboard-vue, chat-vue: HTML. `link rel=icon` в разметке нет.
   - Первопричина: в `public/` этих репозиториев нет `favicon.ico` (у starter, landing, calendar, docs, saas есть).
   - Готово, когда `/favicon.ico` — настоящий ICO.
5. **Landing: превью `/renovation` показывает чужой продукт.** `og:image` = `og-offers.png` — «Монтаж кухни со скидкой до 20%, Форма дерева», а страница — «Ремонт комнаты · Светлый метр».
   - Первопричина: `app/pages/renovation.vue:12`.
   - Репозиторий: b24-ui-template-landing.
   - Готово, когда у страницы своя картинка 1200×630.
6. **b24-icons: превью в соцсетях нет.** На всех страницах нет `og:image`, `twitter:card`, `og:site_name`, `og:locale`. У `/icons/` и `/ai` `og:title` и `og:url` — от главной.
   - Первопричина: `site/app/app.vue:6-8` задаёт их глобально, страницы не переопределяют; готовая `docs/og-image.png` лежит в репозитории, но в `site/public/` её нет.
   - Репозиторий: b24-icons.
   - Готово, когда картинка отдаётся 200 и 1200×630, а `og:url` равен canonical.
7. **Описания репозиториев на GitHub расходятся с продуктом.**
   - chat-vue: «История сохраняется в браузере, ответы формируются локально» — в README SQLite и серверная модель.
   - chat: «с локальными ответами» — в README провайдер через `CHAT_PROVIDER`.
   - editor: «заметок к сделкам… сохранение черновика в браузере» — в демо совместная работа и ИИ.
   - calendar: «встреч по сделкам… недельный календарь, список» — в демо «монтажная бригада», вида «список» нет.
   - dashboard: «Сделки, фильтры и сортировка» — в демо «Заказы интернет-магазина».
   - Готово, когда description совпадает с первым абзацем README.

## Дефекты P2
- **Dashboard (Nuxt):** все 7 страниц sitemap с одним title и description (`nuxt.config.ts:13`, страницы не задают своих). `/inbox/` со слэшем отдаёт 200 и canonical на себя (`app/app.vue:4` берёт `route.path`); у docs, landing, saas canonical нормализован.
- **Превью-снимки вместо карточек:** chat, chat-vue, calendar, dashboard, dashboard-vue, editor отдают снимок экрана 1200×630. В уменьшенном превью текст не читается, названия продукта нет. В chat видны «fixture-model» и «Какая погода в Бордо?», в editor — «Placeholder Image» с логотипом Nuxt. Образец хорошей карточки — docs и saas (`/_og/s/…`).
- **SaaS:**
  - `/login` — title «Вход · Маршрут · Маршрут» (`app/pages/login.vue:4` плюс шаблон `app/app.vue:26`); description не совпадает с `og:description`.
  - `/blog/shift-handover` — `og:image` 1280×720 при заявленных 1200×630, на картинке экран документации (`app/pages/blog/[slug].vue:38`).
- **Landing:** `og:site_name` «Пульс» на страницах «Форма дерева» и «Светлый метр».
- **b24-ui:**
  - нет `og:type` и `og:locale` (`docs/app/app.vue:44`);
  - `/showcase/` без H1; на 6 страницах примеров от 2 до 8 H1 (page-hero, error, page-header, dashboard-navbar, dashboard-panel, headers-and-text);
  - title «Введение - Bitrix24 UI» у двух страниц;
  - «140+» на главной против «150+» в `docs/nuxt.config.ts:690` и в описании на GitHub;
  - заголовок `Link` обещает `text/markdown` для `/`, но `Accept: text/markdown` получает HTML.
- **Editor:** в исходном HTML нет H1, он появляется после JS.
- **Chat и chat-vue:** H1 — приветствие «Доброе утро»; title у обоих одинаковый «Чат с ИИ · Bitrix24 UI».
- **GEO:**
  - `/llms-full.txt` нет у 7 демо на Nuxt (404);
  - у starter-vue и dashboard-vue `llms.txt` и `robots.txt` идут как `text/plain` без charset при русском тексте;
  - английские заголовки в `llms.txt`: «Overview», «Documentation Sets» (docs), «MCP Server», «Notes» (b24-ui);
  - JSON-LD у демо — только `WebSite`, у b24-icons нет.
- **Значки:** `apple-touch-icon` есть только у b24-ui; manifest нет нигде; у b24-icons `/favicon.ico` → 404 (есть только SVG).
- **Название бренда:** «Bitrix24 UI» у starter, chat и библиотеки; «Битрикс24 UI» у docs, editor, landing и в H1 всех README.
- **README шаблонов (все 11):** первый абзац — строка ссылок, назначение идёт после блока установки. Команды и Node 24 совпадают с `package.json` (`engines ^24.0.0`), снимок и лицензия MIT есть, демо-ссылки отдают 200.
  - chat: 7 имён из `.env.example` не названы (`NUXT_APP_SECRET`, `NUXT_OAUTH_GITHUB_CLIENT_ID`, `NUXT_OAUTH_GITHUB_CLIENT_SECRET`, `AI_GATEWAY_API_KEY`, `NUXT_CSURF_ENCRYPT_SECRET`, `CHAT_UPLOAD_TOTAL_BYTES`, `CHAT_UPLOAD_OWNER_BYTES`); нет ссылки на каталог; ссылка «Сборка и публикация» ведёт в ветку `staging/mock-first-templates-116`.
  - Подключение модели (chat, chat-vue) и PartyKit плюс ИИ (editor) описаны.
- **GitHub:** у 10 из 11 шаблонов `homepage` пуст и `topics` пусты (заполнено только у landing, он же единственный `is_template`). У b24-icons лицензия распознаётся как NOASSERTION при файле MIT.

## Системные первопричины
1. SEO-файлы шаблонов (`sitemap.xml`, `og.png`, `llms.txt`) — ручная статика в `public/`, они расходятся с маршрутами (calendar, landing).
2. Общий образ для Vue-демо отдаёт `index.html` на любой путь, поэтому нет 404 и статичный head общий для всех адресов.
3. Нет единого набора для шаблонов: значок, `apple-touch-icon`, `theme-color`, карточка превью, правило canonical сделаны в каждом по-своему.
4. Метаданные GitHub не обновляются вместе с README и демо.
5. Решение по индексации согласовано — все 11 демо открыты, `noindex` только у `/login` в saas. При этом вымышленные компании («Кухни на заказ в Минске», «скидка до 20%») индексируются как настоящие предложения — нужно решение владельца.

## Что не проверено
- **www:** прокси отвечает 502 на `www.*` у всех 14 хостов.
- **Валидаторы превью** (Telegram, VK, X, Facebook) и фактическая индексация в поисковиках.
- **JSON-LD:** проверены разбор JSON и типы, не обязательные поля schema.org.
- **Полный sitemap b24-icons:** проверено 30 из 1690 адресов. b24-ui (205) и b24-js-sdk (100) пройдены целиком — без 404, без расхождений canonical.
- **Ссылки `llms-full.txt`** и ссылки на github.com из `llms.txt` (403 через прокси).
- **Место отката у chat-vue** и конфигурация прокси перед контейнерами.

## Повторная проверка
Все скрипты перезапускаемые, из этого каталога:
- `node scripts/seo.js` — страницы, сайты, картинки; около 9 минут, `--no-render` пропускает проход в браузере.
- `node scripts/dups.js` — полный sitemap b24-ui и b24-js-sdk.
- `node scripts/readme.js` — README и метаданные GitHub.
- `node scripts/matrix.js` — пересборка матрицы; ручные оценки картинок и описаний GitHub зашиты в конце скрипта.

## Файлы
- data/matrix.json
- data/pages.json
- data/sites.json
- data/images.json
- data/dups.json
- data/readme.json
- data/_pages.txt
- scripts/seo.js
- scripts/dups.js
- scripts/readme.js
- scripts/matrix.js
- sheets/sheet-1.jpg … sheet-6.jpg (обзорные листы превью)
