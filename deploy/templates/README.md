# Сборка демо шаблонов

Цепочка: самостоятельный репозиторий шаблона → закреплённый SHA → образ → демо с `/template-build.json` → каталог `/templates/`, MCP и `/vibecoding/`.

**Один манифест исходников — `revision` в [docs/content/templates.yml](../../docs/content/templates.yml).** Исходники одиннадцати демо находятся в репозиториях `bx-shef/b24-ui-template-<id>`; у каждой записи каталога есть `repository` и `revision` — полный SHA коммита main шаблона. Из этого же поля строятся ссылка «Исходный код» на странице `/templates/`, промпт `/vibecoding/` и ответы MCP (`b24-ui-list-templates`, `b24-ui-get-template`, `resource://bitrix24-ui/templates`). Отдельного списка SHA (бывший `deploy/templates/sources.json`) и копий приложений в `staging/mock-first/<id>/` в репозитории нет — это держит `test/utils/docs-templates-single-source.spec.ts`.

Как обновить демо: возьмите SHA коммита в main шаблона с зелёным CI («Проверка шаблона»), замените `revision`, ссылку `…/tree/<revision>` и `uiVersion` (версия `@bxshefby/b24ui-nuxt` из `package-lock.json` шаблона на этом SHA) в `templates.yml` и откройте PR в main. Расхождение `uiVersion` с lock-файлом роняет сборку — шаг [check-ui-version.mjs](check-ui-version.mjs).

[sources.mjs](sources.mjs) разбирает каталог в матрицу `{site, repository, sha, uiVersion}` и отказывает, если SHA неполный, `uiVersion` — не точная версия, репозиторий не `bx-shef/b24-ui-template-<id>` или ссылка на GitHub ведёт не на ту же ревизию. Workflow [template-images.yml](../../.github/workflows/template-images.yml) для каждой строки матрицы:

1. [check-source-ci.sh](check-source-ci.sh) — проверки закреплённого коммита в репозитории шаблона завершены и зелёные;
2. клонирует шаблон на закреплённом SHA ([build-image.sh](build-image.sh) сверяет `HEAD` с ним) и сверяет `uiVersion` каталога с версией `@bxshefby/b24ui-nuxt`, которую ставит `package-lock.json` шаблона ([check-ui-version.mjs](check-ui-version.mjs));
3. пишет `template-build.json` (в корень проекта для импорта при сборке и в `public/`), собирает образ по [Dockerfile](Dockerfile), запускает контейнер и проверяет главную страницу и `/template-build.json`. Для Landing также проверяется `/offers?segment=existing`, для чатов — `/api/chats`.

Поля `/template-build.json`: `template` — id шаблона, `sourceRepository` и `sourceSha` — репозиторий шаблона и закреплённый SHA (они же в OCI-метках `org.opencontainers.image.source`/`revision`), `repository` и `sha` — сборка b24-ui, `runId`, `number`, `attempt` — запуск GitHub Actions, `ga4` и `metrika` — счётчики. Шаблоны читают `repository`, `sha` и `runId` (ссылка «О шаблоне» на запуск сборки) и `sourceSha` (ссылка на исходники) — имена полей не менять. В логе шага и в сводке запуска — строка `IMAGE <id> <ID образа> <template-build.json>`.

**PR (в main или в ветку `staging/mock-first-templates-116`)** — собираются и проверяются все одиннадцать образов; входа в ghcr и push нет. **Публикация** — только push в ветку `staging/mock-first-templates-116`: образы с тегом `:<commit-b24-ui>`, после проверки всех одиннадцати — тег `:staging`. Тег `:staging` тянут сервер демо (`install-server.sh` пишет его в compose) и Watchtower, поэтому push в эту ветку — выкладка в прод. Если за время сборки изменился каталог, манифест или пайплайн, тег обновит запуск с актуальными входными файлами.

С 10 декабря 2026 года владелец разрешил координатору плановые выкладки проверенных исправлений всех 11 шаблонов. Очередь просматривается по рабочим дням; исправление поломки основного сценария можно выпустить раньше. Если готов один шаблон, меняется только его запись в каталоге. Расходы, секреты, платные провайдеры и изменение прав доступа требуют отдельного решения владельца.

Сопровождающий передаёт точный коммит main с зелёным CI, установленную версию UI и сценарий повторной проверки. Координатор сверяет lockfile, выпускает набор через PR в ветку выкладки, проверяет публичные домены и обновляет ссылки каталога. Задачу закрывают после проверки результата на сайте. При выпуске UI, Icons или JS SDK учитываются фактические зависимости; обновления UI и Icons сначала проверяют в Landing, SDK — в шаблоне с соответствующей интеграцией.

После публикации `deploy/templates/update-server.sh <commit-b24-ui>` проверяет соответствие тегов и работающих контейнеров, доступность одиннадцати демо по HTTPS и страницу Landing `/offers`. Сверить исходную ревизию каждого запущенного демо можно по `/template-build.json` на его домене: `sourceSha` равен `revision` в каталоге.

Каталог документации получает список и порядок шаблонов из `docs/content/templates.yml`, превью — из `docs/public/assets/templates/business/`. [Описание бизнес-сценариев и первоисточники](business-content.md) хранится рядом с манифестом.

### Серверная настройка Chat и Chat Vue

Оба чата запускают Node.js в Docker. Для каждого приложения установщик создаёт отдельный файл окружения в `/home/bitrix/b24-ui-templates` (`chat.env` и `chat-vue.env`) и отдельный том в `/app/data`. В томе сохраняются диалоги и ключи подписи сеансов. В существующей установке перед сменой типа тома сохраните данные чата, если они уже появились в анонимном томе Docker.

Настройки провайдера вводит администратор на сервере. Для OpenAI укажите `CHAT_PROVIDER=openai`, для DeepSeek — `CHAT_PROVIDER=deepseek`. Укажите актуальное имя доступной на вашем аккаунте модели в `CHAT_MODEL`, API-ключ в `CHAT_API_KEY` и отдельный код доступа для пользователей в `CHAT_OPERATOR_TOKEN`. Для совместимого с OpenAI сервиса предусмотрены `CHAT_PROVIDER=compatible` и `CHAT_BASE_URL`. Секреты загружаются контейнером при старте. После изменения env-файлов примените настройки командой из каталога установки.

```sh
docker compose -p b24-ui-templates -f compose.yml up -d --force-recreate chat chat-vue
```

Editor использует тот же серверный образ с собственным томом и файлом окружения `editor.env`. Параметры провайдера используются для команд редактирования с ИИ. Адрес сервера совместного редактирования задаётся в `NUXT_PUBLIC_PARTYKIT_HOST`.
