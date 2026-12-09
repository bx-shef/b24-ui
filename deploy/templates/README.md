# Сборка демо шаблонов

Цепочка: самостоятельный репозиторий шаблона → закреплённый SHA → образ → демо с `/template-build.json` → каталог `/templates/`, MCP и `/vibecoding/`.

**Один манифест исходников — `revision` в [docs/content/templates.yml](../../docs/content/templates.yml).** Исходники одиннадцати демо находятся в репозиториях `bx-shef/b24-ui-template-<id>`; у каждой записи каталога есть `repository` и `revision` — полный SHA коммита main шаблона. Из этого же поля строятся ссылка «Исходный код» на странице `/templates/`, промпт `/vibecoding/` и ответы MCP (`b24-ui-list-templates`, `b24-ui-get-template`, `resource://bitrix24-ui/templates`). Отдельного списка SHA (бывший `deploy/templates/sources.json`) и копий приложений в `staging/mock-first/<id>/` в репозитории нет — это держит `test/utils/docs-templates-single-source.spec.ts`.

Как обновить демо: возьмите SHA коммита в main шаблона с зелёным CI («Проверка шаблона»), замените `revision`, ссылку `…/tree/<revision>` и `uiVersion` (версия `@bxshefby/b24ui-nuxt` из `package-lock.json` шаблона на этом SHA) в `templates.yml` и откройте PR в main. Расхождение `uiVersion` с lock-файлом роняет сборку — шаг [check-ui-version.mjs](check-ui-version.mjs).

[sources.mjs](sources.mjs) разбирает каталог в матрицу `{site, repository, sha, uiVersion}` и отказывает, если SHA неполный, `uiVersion` — не точная версия, репозиторий не `bx-shef/b24-ui-template-<id>` или ссылка на GitHub ведёт не на ту же ревизию. Workflow [template-images.yml](../../.github/workflows/template-images.yml) для каждой строки матрицы:

1. [check-source-ci.sh](check-source-ci.sh) — проверки закреплённого коммита в репозитории шаблона завершены и зелёные;
2. клонирует шаблон на закреплённом SHA ([build-image.sh](build-image.sh) сверяет `HEAD` с ним) и сверяет `uiVersion` каталога с версией `@bxshefby/b24ui-nuxt`, которую ставит `package-lock.json` шаблона ([check-ui-version.mjs](check-ui-version.mjs));
3. пишет `template-build.json` (в корень проекта для импорта при сборке и в `public/`), собирает образ по [Dockerfile](Dockerfile), запускает контейнер и проверяет главную страницу и `/template-build.json`. Для Landing также проверяется `/offers?segment=existing`, для чатов — `/api/chats`.

Поля `/template-build.json`: `template` — id шаблона, `sourceRepository` и `sourceSha` — репозиторий шаблона и закреплённый SHA (они же в OCI-метках `org.opencontainers.image.source`/`revision`), `repository` и `sha` — сборка b24-ui, `runId`, `number`, `attempt` — запуск GitHub Actions, `ga4` и `metrika` — счётчики. Шаблоны читают `repository`, `sha` и `runId` (ссылка «О шаблоне» на запуск сборки) и `sourceSha` (ссылка на исходники) — имена полей не менять. В логе шага и в сводке запуска — строка `IMAGE <id> <ID образа> <template-build.json>`.

**PR (в main или в ветку `staging/mock-first-templates-116`)** — собираются и проверяются все одиннадцать образов; входа в ghcr и push нет. **Публикация** — только push в ветку `staging/mock-first-templates-116`: образы с тегом `:<commit-b24-ui>`, после проверки всех одиннадцати — тег `:staging`. Тег `:staging` тянут сервер демо (`install-server.sh` пишет его в compose) и Watchtower, поэтому push в эту ветку — выкладка в прод и делается только по слову владельца. Если за время сборки изменился каталог, манифест или пайплайн, тег обновит запуск с актуальными входными файлами.

После публикации `deploy/templates/update-server.sh <commit-b24-ui>` проверяет соответствие тегов и работающих контейнеров, доступность одиннадцати демо по HTTPS и страницу Landing `/offers`. Сверить исходную ревизию каждого запущенного демо можно по `/template-build.json` на его домене: `sourceSha` равен `revision` в каталоге.

Каталог документации получает список и порядок шаблонов из `docs/content/templates.yml`, превью — из `docs/public/assets/templates/business/`. [Описание бизнес-сценариев и первоисточники](business-content.md) хранится рядом с манифестом.

### Серверная настройка Chat и Chat Vue

Оба чата запускают Node.js в Docker. Для каждого приложения установщик создаёт отдельный файл окружения в `/home/bitrix/b24-ui-templates` (`chat.env` и `chat-vue.env`) и отдельный том в `/app/data`. В томе сохраняются диалоги и ключи подписи сеансов. В существующей установке перед сменой типа тома сохраните данные чата, если они уже появились в анонимном томе Docker.

Настройки провайдера вводит администратор на сервере. Для OpenAI укажите `CHAT_PROVIDER=openai`, для DeepSeek — `CHAT_PROVIDER=deepseek`. Укажите актуальное имя модели в `CHAT_MODEL` и API-ключ в `CHAT_API_KEY`. Для совместимого с OpenAI сервиса предусмотрены `CHAT_PROVIDER=compatible` и `CHAT_BASE_URL`. Секреты загружаются контейнером при старте. После изменения env-файлов примените настройки командой из каталога установки.

```sh
docker compose -p b24-ui-templates -f compose.yml up -d --force-recreate chat chat-vue
```

Editor использует тот же серверный образ с собственным томом и файлом окружения `editor.env`. Параметры провайдера используются для команд редактирования с ИИ. Адрес сервера совместного редактирования задаётся в `NUXT_PUBLIC_PARTYKIT_HOST`.

### DeepSeek на демо: порядок настройки

Решение владельца от 09.12.2026: на демо Chat, Chat Vue и Editor работает настоящая модель DeepSeek.

1. **Ключ и расходы (владелец).** В кабинете DeepSeek заведите отдельный ключ только для демо и задайте предел расходов. Ключ не отправляйте в чат, задачи и PR: он вводится только на сервере на шаге 3 и хранится только в `chat.env`, `chat-vue.env`, `editor.env` (права 600). В репозитории, образе, ответах сервера и журналах его нет.
2. **Имя модели.** Не берите его по памяти: `GET https://api.deepseek.com/models` с вашим ключом отдаёт актуальный список (скрипт на шаге 3 сверяет его сам). На 09.12.2026 страница цен DeepSeek называет `deepseek-flash` и `deepseek-v4-pro`; `deepseek-chat` и `deepseek-reasoner` сняты с 24.07.2026, и `.env.example` старых ревизий шаблонов ещё предлагает `deepseek-chat`. Нужна ревизия шаблонов, где по умолчанию `deepseek-flash`.
3. **Настройка одной командой.** На сервере под `bitrix`:

   ```sh
   cd /home/bitrix/b24-ui-templates
   curl -fsSLO https://raw.githubusercontent.com/bx-shef/b24-ui/main/deploy/templates/configure-ai.sh
   bash configure-ai.sh --public
   ```

   Скрипт скачивайте с проверенного коммита, а не с подвижной ветки, если нужна защита от подмены: он получает платный ключ. С `--public` он отказывается работать, пока конфиг прокси не перезаписывает `X-Forwarded-For` (сначала повторный запуск `install-server.sh` по слову владельца). Старые `CHAT_BASE_URL` и `CHAT_MODELS` скрипт удаляет из env-файлов: иначе ключ ушёл бы на прежний адрес. Скрипт спрашивает ключ скрытым вводом (ключ не попадает ни в аргументы, ни в историю оболочки), сверяет модель (`--model`, по умолчанию `deepseek-flash`) со списком аккаунта, обновляет в трёх env-файлах `CHAT_PROVIDER`, `CHAT_MODEL`, `CHAT_API_KEY`, `CHAT_PUBLIC_ACCESS`, сохраняя остальные строки, пересоздаёт `chat chat-vue editor` и проверяет `/api/model`, `/api/provider`. Вручную то же — те же переменные в env-файлах и `docker compose -p b24-ui-templates -f compose.yml up -d --force-recreate chat chat-vue editor`.
4. **Доступ без кода.** Без `CHAT_OPERATOR_TOKEN` старые ревизии шаблонов считают провайдера ненастроенным, а ответ модели закрыт ошибкой 401 или 403: посетитель видит окно «Администратору нужно подключить ИИ-провайдера». Поэтому демо — `--public` (`CHAT_PUBLIC_ACCESS=1`): ответ без кода, но с лимитами. Код оператора из `CHAT_OPERATOR_TOKEN` по-прежнему идёт без лимитов. Нужны ревизии шаблонов с этой переменной (PR в репозитории шаблонов `chat`, `chat-vue`, `editor`) и в `revision` каталога.
5. **Лимиты от злоупотреблений.** По умолчанию: Chat и Chat Vue — 20 ответов в час на посетителя, 400 в сутки на стенд, вопрос до 2000 символов без вложений (в открытом демо они не принимаются), до 40 сообщений в разговоре, ответ до 4000 токенов; Editor — 30 действий в час на посетителя, 500 в сутки на стенд, текст до 4000 символов. Значения меняются через `CHAT_LIMIT_VISITOR_PER_HOUR`, `CHAT_LIMIT_STAND_PER_DAY`, `CHAT_LIMIT_PROMPT_CHARS` (в чатах ещё `CHAT_LIMIT_CHAT_MESSAGES`, `CHAT_LIMIT_OUTPUT_TOKENS`). Счётчики в памяти процесса: пересоздание контейнера обнуляет их, поэтому суточный потолок стенда не заменяет предел расходов у ключа. Лимит на посетителя считается по `X-Forwarded-For`; `install-server.sh` теперь задаёт его на каждом стенде (`$remote_addr`, перезаписью). На уже установленном сервере прокси получает правку после повторного запуска `install-server.sh`.
6. **Сбой модели.** Нет средств (402), отказ ключа, перегрузка и тайм-аут показываются посетителю понятным сообщением с возможностью повторить; текст провайдера и ключ в ответ и журнал не попадают.

Ответы без заглушек проверяются на чистом браузере (1440 и 390 px): вопрос → ответ потоком, второй вопрос учитывает первый, переписка остаётся после перезагрузки, «Стоп» и повтор после ошибки работают. Для Editor — действие с ИИ над выделенным текстом.

### Совместная работа Editor: сервер PartyKit

`NUXT_PUBLIC_PARTYKIT_HOST` — адрес отдельного сервера PartyKit без схемы и пути (например, `editor-rooms.example.org`), он должен поддерживать WSS. Сам сервер в Docker-образ демо не входит: это проект `partykit/` репозитория `bx-shef/b24-ui-template-editor`.

1. **Развернуть** (владелец): `npx partykit login`, затем в клоне репозитория шаблона `npx partykit deploy`. Команда печатает адрес вида `b24-editor-rooms.<аккаунт>.partykit.dev`. Обработчик стирает комнату через 24 часа после последней активности, чтобы демо не хранило чужие документы бессрочно.
2. **Указать адрес**: `bash configure-ai.sh --public --partykit-host <адрес>` или строка `NUXT_PUBLIC_PARTYKIT_HOST=<адрес>` в `editor.env` и `docker compose -p b24-ui-templates -f compose.yml up -d --force-recreate editor`.
3. **Пересборка образа не нужна.** Переменная объявлена в `runtimeConfig.public`, поэтому Nuxt читает `NUXT_PUBLIC_PARTYKIT_HOST` при запуске сервера, а не при сборке (проверено на собранном образе без переменной). Достаточно пересоздать контейнер.
4. **Проверка**: два разных браузера открывают `https://editor.templates.bx-shef.by/?room=<имя>`; правка из первого видна во втором за секунды, видны курсоры, после перезагрузки текст на месте.

Если развернуть PartyKit нельзя, решает владелец: убрать обещание совместной работы из описания шаблона, каталога и README.
