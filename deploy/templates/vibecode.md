# Вайбкод из каталога шаблонов

В [каталоге](../../docs/content/templates.yml) найдите запись по id. MCP возвращает те же поля через `b24-ui-list-templates`, `b24-ui-get-template` и `resource://bitrix24-ui/templates`. Запрос к каталогу ничего не публикует.

## Сборка в своём проекте

1. Склонируйте main репозитория шаблона. Сравните `git rev-parse HEAD` с `deploy.vibecode.sha`. При несовпадении профиль относится к другой версии. Сначала перепроверьте его на новом исходном коде.
2. В корневой файл `vibecode.json` перенесите **только** поле `catalog` вместе с именем. Сохраните имеющиеся профили и закоммитьте файл. [Action из PR #30](https://github.com/bx-shef/b24-ui-template-starter/pull/30) читает его из HEAD. SHA Action и SHA вашего коммита отличаются от SHA шаблона.
3. Пример для Starter Nuxt до появления специальной ручки здоровья в main

```json
{
  "catalog": {
    "runtime": "node24",
    "directory": ".output",
    "start": "node server/index.mjs",
    "healthPath": "/"
  }
}
```

4. После checkout коммита проекта и настройки Node.js 24 на Linux добавьте шаги. Берите `uses` из поля `action` выбранной записи. В режиме проверки секреты не нужны.

```yaml
- run: npm ci
- run: npm run build
- uses: bx-shef/b24-ui-template-starter@bfb7062b46f988521afc0fb76c9d1f09e0617f40
  with:
    profile: catalog
    deploy: 'false'
```

Если в профиле есть `prepare`, сохраните [скрипт подготовки](prepare-vibecode.sh) в своём проекте как `scripts/prepare-vibecode.sh` и добавьте шаг `- run: bash scripts/prepare-vibecode.sh` между сборкой и Action. Nitro может оставить символические ссылки. Скрипт проверяет границы .output и разворачивает внутренние ссылки в чистый каталог vibe-dist. При повторной сборке начинайте с чистой рабочей копии.

Action помещает содержимое `catalog.directory` прямо в корень архива. Старт выполняется из этого корня. Для static проверьте прямое открытие маршрута с возвратом index.html. У обоих чатов сохраните сервер, миграции и lifecycle-скрипты npm, включая postbuild Chat Vue. Настройте доступное для записи постоянное хранилище и переменные serverEnv по README. Не включайте секреты в клиентскую сборку.

## Публикация по отдельному решению владельца

Сверьтесь с [Deploy API](https://vibecode.bitrix24.tech/docs/infra/deploy/deploy). Только в защищённом шаге ручного запуска для существующего приватного приложения укажите `deploy: 'true'`, `server` из переменной VIBE_SERVER_ID и при обновлении `base` с исходной версией снимка. Передайте VIBE_API_KEY и VIBE_ENV_JSON через secrets в env этого шага. VIBE_ENV_JSON заменяет весь набор переменных. Сверьте его перед обновлением. Проверьте HTTP, маршруты checks, доступ и версию. Не публикуйте частные адреса и идентификаторы.

## Обновление и результаты

После изменения main сверьте package.json, lockfile, конфигурацию сервера и пути. Обновите sha и параметры профиля, удалите local и live. При смене Action проверьте код и обновите полный SHA во всех записях и примере. Откройте PR. Матрица Template images → vibecode на чистой копии сравнит SHA, добавит конфигурацию временным локальным коммитом, соберёт, упакует реальным pack из Action и проверит распакованное приложение. Для одной строки на Ubuntu с Node 24, jq и Chrome из корня проекта выполните

```sh
npm install --no-save --no-package-lock --ignore-scripts --prefix deploy/templates yaml@2.9.0
bash deploy/templates/check-vibecode.sh chat-vue
```

Каждый результат хранится отдельно в полях `local` и `live` внутри `deploy.vibecode`. Оба принимают объект с полным `sha` исходного шаблона и `url` на публичный отчёт GitHub Actions или комментарий к задаче без секретов. Отсутствие поля означает отсутствие подтверждения. Для live укажите в отчёте также коммит адаптированного проекта и итог проверки на платформе. Локальный запуск и dry run не подтверждают работу в Вайбкоде.
