# Mock-first шаблоны B24 UI

Прототипы из локальной ветки по [аудиту #116](https://github.com/bx-shef/b24-ui/issues/116). Они используют один набор сценариев и локальных данных для Nuxt и Vue/Vite.

Запуск из корня репозитория на поддерживаемой версии Node.js:

```sh
pnpm install --frozen-lockfile
pnpm exec nuxt-module-build build --stub
pnpm exec nuxt prepare playgrounds/nuxt
pnpm docs
```

В документации откройте `/templates/`. Карточки ведут на локальные сценарии, а верхние вкладки переключают Nuxt и Vue. MCP документации доступен по `/mcp/`.

Для проверки Vue/Vite в отдельном терминале выполните `pnpm --dir playgrounds/vue exec vite` и откройте `/mock-first`. Компоненты подключает существующий Vite-плагин B24 UI.

Перед переносом выберите нужный сценарий, перенесите соответствующий экран и fixtures, подключите опубликованную версию B24 UI через адаптер нового репозитория. Дальнейшие шаги для платформы описаны в [рецепте Skills](../../skills/b24-ui-nuxt/references/recipes/mock-first-templates.md).
