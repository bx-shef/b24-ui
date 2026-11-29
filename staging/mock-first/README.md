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

## Самостоятельные Starter

- [Starter Nuxt](starter/) — Nuxt с SSR и корневым `B24App`.
- [Starter Vue](starter-vue/) — Vite, плагин Vue, Vue Router и корневой `B24App`. Маршрут `/mock-first` можно открыть напрямую.

Каждый Starter использует опубликованный `@bxshefby/b24ui-nuxt@2.16.1` и собственный `package-lock.json`. Для проверки скопируйте каталог выбранного Starter за пределы монорепозитория, чтобы сборщик использовал его собственный TypeScript-конфиг. Из корня копии на Node.js 24 выполните:

```sh
npm ci
npm run build
npm run typecheck
npm run preview
```

Откройте адрес, который выведет сервер, и нажмите «Проверить действие». На экране появится локальное подтверждение. Для запуска в режиме разработки используйте `npm run dev`.

Для остальных сценариев выберите нужный экран и fixtures, подключите опубликованную версию B24 UI через адаптер нового репозитория и сверьтесь с [рецептом Skills](../../skills/b24-ui-nuxt/references/recipes/mock-first-templates.md).
