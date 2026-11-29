# Шаблоны Bitrix24 UI для аудита #116

Каждая папка ниже — корень самостоятельного репозитория с исходниками, инструкциями и npm lockfile. Шаблоны используют опубликованный `@bxshefby/b24ui-nuxt@2.16.1`. Сценарии работают на локальных данных.

| Каталог | Целевой репозиторий | Сценарий |
| --- | --- | --- |
| [starter](starter/) | `bx-shef/b24-ui-template-starter` | Первый экран Nuxt и локальное подтверждение |
| [starter-vue](starter-vue/) | `bx-shef/b24-ui-template-starter-vue` | Первый экран Vue/Vite и прямой маршрут |
| [dashboard](dashboard/) | `bx-shef/b24-ui-template-dashboard` | Рабочие разделы, сделки, сортировка, фильтры и повтор в Nuxt |
| [dashboard-vue](dashboard-vue/) | `bx-shef/b24-ui-template-dashboard-vue` | Те же данные и сценарии в Vue/Vite |
| [docs](docs/) | `bx-shef/b24-ui-template-docs` | Статьи, поиск, Markdown, llms.txt и read-only MCP |
| [landing](landing/) | `bx-shef/b24-ui-template-landing` | Страница продукта, преимущества и демонстрационная заявка |
| [saas](saas/) | `bx-shef/b24-ui-template-saas` | Тарифы, вход, регистрация, документация, блог и история изменений |
| [chat](chat/) | `bx-shef/b24-ui-template-chat` | Локальные ответы, ошибка, повтор, отмена и очистка |
| [calendar](calendar/) | `bx-shef/b24-ui-template-calendar` | Создание и перенос встреч |
| [editor](editor/) | `bx-shef/b24-ui-template-editor` | Редактирование и сохранение заметки |
| [chat-vue](chat-vue/) | `bx-shef/b24-ui-template-chat-vue` | Несколько локальных диалогов на Vue/Vite |

Для проверки скопируйте каталог выбранного шаблона за пределы монорепозитория. Из корня копии на Node.js 24 выполните:

```sh
npm ci
npm run lint
npm run build
npm run typecheck
npm run preview
```

Перенесите содержимое папки выбранного шаблона в корень соответствующего нового репозитория. При публикации Vue/Vite настройте SPA fallback. Для Nuxt используйте Node.js-сервер из `.output`.

## Каталог и MCP

Текущие записи в `docs/content/templates.yml` содержат стабильные ID, имена будущих репозиториев, версию пакета и ссылки на источники с закреплёнными ревизиями. Маршруты `/templates/<id>/` показывают сокращённые локальные прототипы. MCP каталога читает те же записи.

Для запуска каталога из корня монорепозитория:

```sh
pnpm install --frozen-lockfile
pnpm exec nuxt-module-build build --stub
pnpm exec nuxt-module-build prepare
pnpm exec nuxt prepare playgrounds/nuxt
pnpm docs
```

Откройте `/templates/` для каталога и `/mcp/` для MCP. Прототипы также доступны через `/mock-first` в playground Nuxt и Vue/Vite.

После публикации добавьте подтверждённые ссылки на исходники и демо в записи каталога и проверьте sitemap и canonical на публичных адресах. Рецепт для агента хранится вместе со [Skill](../../skills/b24-ui-nuxt/references/recipes/mock-first-templates.md).

## Ресурсы BX-SHEF

[Bitrix24 UI](https://b24-ui.bx-shef.by/) · [JS SDK](https://b24-js-sdk.bx-shef.by/) · [Icons](https://b24-icons.bx-shef.by/)

## Скриншоты

Снимки сделаны в Chromium. Светлая тема — 1280 × 840, тёмная — 390 × 844.

| Шаблон | Desktop | Mobile |
| --- | --- | --- |
| [dashboard](dashboard/README.md) | [Светлая](dashboard/screenshots/desktop.png) | [Тёмная](dashboard/screenshots/mobile.png) |
| [dashboard-vue](dashboard-vue/README.md) | [Светлая](dashboard-vue/screenshots/desktop.png) | [Тёмная](dashboard-vue/screenshots/mobile.png) |
| [starter](starter/README.md) | [Светлая](starter/screenshots/desktop.png) | [Тёмная](starter/screenshots/mobile.png) |
| [starter-vue](starter-vue/README.md) | [Светлая](starter-vue/screenshots/desktop.png) | [Тёмная](starter-vue/screenshots/mobile.png) |
| [docs](docs/README.md) | [Светлая](docs/screenshots/desktop.png) | [Тёмная](docs/screenshots/mobile.png) |
| [landing](landing/README.md) | [Светлая](landing/screenshots/desktop.png) | [Тёмная](landing/screenshots/mobile.png) |
| [saas](saas/README.md) | [Светлая](saas/screenshots/desktop.png) | [Тёмная](saas/screenshots/mobile.png) |
| [chat](chat/README.md) | [Светлая](chat/screenshots/desktop.png) | [Тёмная](chat/screenshots/mobile.png) |
| [calendar](calendar/README.md) | [Светлая](calendar/screenshots/desktop.png) | [Тёмная](calendar/screenshots/mobile.png) |
| [editor](editor/README.md) | [Светлая](editor/screenshots/desktop.png) | [Тёмная](editor/screenshots/mobile.png) |
| [chat-vue](chat-vue/README.md) | [Светлая](chat-vue/screenshots/desktop.png) | [Тёмная](chat-vue/screenshots/mobile.png) |
