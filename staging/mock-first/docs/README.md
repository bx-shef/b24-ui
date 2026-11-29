# Bitrix24 UI · docs

Самостоятельный шаблон на Node.js 24 и `@bxshefby/b24ui-nuxt@2.16.1`. Демонстрационный сценарий работает с локальными данными и без настроек портала.

```sh
npm ci
npm run lint
npm run build
npm run typecheck
npm run preview
```

Для разработки используйте `npm run dev`. Production-сервер также запускается командой `node .output/server/index.mjs`.

## Сценарий

Откройте /guide/start. Поиск фильтрует статьи по заголовку и описанию. Исходный Markdown доступен через /api/raw/start, индекс для агентов — через /llms.txt. Read-only MCP на /mcp предоставляет list-pages и get-page.

## Источники для сверки

- [nuxt-ui-templates/docs @e77cb1f](https://github.com/nuxt-ui-templates/docs/tree/e77cb1f6b84dea880ea0d1d54b3b456f8e0920dc)

## Предпросмотр

![Docs · Nuxt · Bitrix24 UI](screenshots/desktop.png)

[Мобильный экран](screenshots/mobile.png)

## Ресурсы BX-SHEF

[Bitrix24 UI](https://b24-ui.bx-shef.by/) · [JS SDK](https://b24-js-sdk.bx-shef.by/) · [Icons](https://b24-icons.bx-shef.by/)
