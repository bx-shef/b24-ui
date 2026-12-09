# Иконки bx24 для AI-агентов

> 1687 иконок коллекции `bx24` (версия 0.7.0). Имя — `i-bx24-<набор>-<имя>` в Nuxt и b24-ui, `bx24:<набор>-<имя>` в Iconify. Имена не придумывайте: ищите через MCP или в каталоге https://b24-icons.bx-shef.by/.

## Три пути

- Задать вопрос: чат документации b24-ui — https://b24-ui.bx-shef.by/ (кнопка «Спросить AI»)
- Подключить агента: MCP, навыки и llms.txt — разделы ниже
- Создать приложение с AI: https://b24-ui.bx-shef.by/vibecoding/

## MCP

MCP-сервер b24-ui ищет иконки по-русски, по-английски и по старому имени компонента, отдаёт SVG и примеры кода. Своего MCP у каталога нет.

```bash
claude mcp add --transport http b24-ui https://b24-ui.bx-shef.by/mcp/
```

Инструменты: `b24-ui-search-icons`, `b24-ui-get-icon`; в ответе `collectionVersion`. Другие клиенты: https://b24-ui.bx-shef.by/docs/getting-started/ai/mcp/

## Skills

```bash
npx skills add bx-shef/b24-ui
```

Навык `b24-ui-nuxt` — интерфейс на b24-ui, иконки bx24 через MCP. Навык `bx24-icons-migration` — в пакете `@bxshefby/icons-migrate`. Подробно: https://b24-ui.bx-shef.by/docs/getting-started/ai/skills/

## llms.txt и данные

- https://b24-icons.bx-shef.by/llms.txt — справка (индекс); https://b24-icons.bx-shef.by/llms-full.txt — справка и все иконки
- https://b24-icons.bx-shef.by/data/search.json — поиск: группы, ключевые слова ru/en, старые имена
- https://b24-icons.bx-shef.by/data/icons.json — коллекция Iconify JSON
- https://b24-icons.bx-shef.by/svg/<имя>.svg — файл одной иконки

## Переход со старой библиотеки

```bash
npx @bxshefby/icons-migrate src            # отчёт
npx @bxshefby/icons-migrate src --write    # применить
```

Для проектов на b24-ui — с `@bxshefby/b24ui-nuxt` 2.17.0 и новее. Навык: `node_modules/@bxshefby/icons-migrate/skills/bx24-icons-migration/SKILL.md`.

## Справочник

- b24-ui 2.17+: `<B24Button icon="i-bx24-outline-check-l" />`, `<B24Icon name="i-bx24-outline-check-l" />` — коллекция подключена модулем
- Nuxt, Nuxt UI: `icon: { customCollections: [bx24] }` из `@bxshefby/icons-json`, `<UIcon name="i-bx24-outline-check-l" />`
- Vue / React: `addCollection(bx24)` из `@iconify/vue` / `@iconify/react`, `<Icon icon="bx24:outline-check-l" />`
