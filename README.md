<!-- bx-shef-header:start -->
<p align="center">
  <a href="https://b24-ui.bx-shef.by/"><img src="docs/public/og-image.jpg" alt="Bitrix24 UI" width="100%"></a>
</p>

<p align="center">
  <a href="https://b24-ui.bx-shef.by/"><img src="https://img.shields.io/badge/Bitrix24-UI%20Kit-2fc6f6?style=flat&amp;labelColor=121118&amp;color=2fc6f6" alt="Bitrix24 UI Kit"></a>
  <a href="https://github.com/bx-shef/b24-ui/releases"><img src="https://img.shields.io/github/v/release/bx-shef/b24-ui?style=flat&amp;labelColor=121118&amp;color=4B3CD0" alt="Выпуск GitHub"></a>
  <a href="https://www.npmjs.com/package/@bxshefby/b24ui-nuxt"><img src="https://img.shields.io/npm/v/@bxshefby/b24ui-nuxt?style=flat&amp;labelColor=121118&amp;color=4B3CD0" alt="npm @bxshefby/b24ui-nuxt"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/%D0%9B%D0%B8%D1%86%D0%B5%D0%BD%D0%B7%D0%B8%D1%8F-MIT-4B3CD0?style=flat&amp;labelColor=121118&amp;color=4B3CD0" alt="MIT"></a>
</p>

# Bitrix24 UI — `@bxshefby/b24ui-nuxt`

Компоненты Nuxt и Vue для приложений Битрикс24.

[Сайт и документация](https://b24-ui.bx-shef.by/)
<!-- bx-shef-header:end -->

Репозиторий — русскоязычный форк [bitrix24/b24ui](https://github.com/bitrix24/b24ui), который регулярно
синхронизируется с [nuxt/ui](https://github.com/nuxt/ui).

## Что умеет

* **Компоненты Битрикс24.** Кнопки, формы, таблицы, меню, диалоги и другие элементы в оформлении портала, с темами и тёмным режимом.
* **Nuxt и Vue.** Модуль для Nuxt и плагин для Vite с Vue; Tailwind CSS и иконки Битрикс24 подключаются из коробки.
* **Документация по-русски.** Каждый компонент — с примерами, параметрами и темой оформления.
* **Для AI-агентов.** Страницы документации отдаются в `llms.txt`, а MCP-сервер сайта даёт агенту поиск по компонентам.
* **Синхронизация с nuxt/ui.** Новые возможности апстрима переносятся по одному изменению, с проверкой.

## Установка

**Требования.** Vue 3.5+ и Tailwind CSS 4.

```bash
pnpm add @bxshefby/b24ui-nuxt tailwindcss
```

```bash
yarn add @bxshefby/b24ui-nuxt tailwindcss
```

```bash
npm install @bxshefby/b24ui-nuxt tailwindcss
```

```bash
bun add @bxshefby/b24ui-nuxt tailwindcss
```

Приложение уже стоит на пакете родительского проекта? Переход — [Имя пакета](https://b24-ui.bx-shef.by/docs/getting-started/package/).

### Nuxt

1. Добавьте модуль в `nuxt.config.ts`:

```ts
export default defineNuxtConfig({
  modules: ['@bxshefby/b24ui-nuxt'],
  css: ['~/assets/css/main.css']
})
```

2. Подключите Tailwind CSS и Bitrix24 UI в `app/assets/css/main.css`:

```css
@import "tailwindcss";
@import "@bxshefby/b24ui-nuxt";
```

Подробнее — [установка в Nuxt](https://b24-ui.bx-shef.by/docs/getting-started/installation/nuxt/).

### Vue

1. Добавьте Vite-плагин в `vite.config.ts`:

```ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import bitrix24UIPluginVite from '@bxshefby/b24ui-nuxt/vite'

export default defineConfig({
  plugins: [
    vue(),
    bitrix24UIPluginVite()
  ]
})
```

2. Подключите Vue-плагин в `src/main.ts`:

```ts
import './assets/css/main.css'

import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import b24UiPlugin from '@bxshefby/b24ui-nuxt/vue-plugin'
import App from './App.vue'

const app = createApp(App)

const router = createRouter({
  routes: [],
  history: createWebHistory()
})

app.use(router)
app.use(b24UiPlugin)

app.mount('#app')
```

3. Подключите Tailwind CSS и Bitrix24 UI в `src/assets/css/main.css`:

```css
@import "tailwindcss";
@import "@bxshefby/b24ui-nuxt";
```

Подробнее — [установка в Vue](https://b24-ui.bx-shef.by/docs/getting-started/installation/vue/).

## Документация и AI

| Что | Где |
|---|---|
| Документация и примеры | <https://b24-ui.bx-shef.by/> |
| «Спросить AI» — чат по документации | кнопка в шапке сайта, горячая клавиша `Ctrl/Cmd + I` |
| Файлы для AI-инструментов | [`/llms.txt`](https://b24-ui.bx-shef.by/llms.txt) и [`/llms-full.txt`](https://b24-ui.bx-shef.by/llms-full.txt) |
| MCP-сервер документации | <https://b24-ui.bx-shef.by/mcp> |
| Навыки для агентов | [`skills/`](skills) |
| Правила для AI-ассистентов в репозитории | [`AGENTS.md`](AGENTS.md) |

## Нужна разработка

Приложение на Bitrix24 UI, доработка компонентов или тема под ваш проект — оставьте
[запрос на разработку](https://cowork.bx-shef.by/?type=dev&product=b24-ui#start).

## Участие в разработке

[Карта проекта](docs/project-map.md) поможет запустить библиотеку и сверить состояние сайта, пакета и демо.

Вот несколько способов принять участие:

- **Безопасность.** Нашли уязвимость? [Сообщите о ней приватно](https://github.com/bx-shef/b24-ui/security/advisories/new), а не через формы ниже. Что считается уязвимостью, сказано в [SECURITY.md](SECURITY.md).
- **Ошибки.** [Создайте отчёт об ошибке](https://github.com/bx-shef/b24-ui/issues/new?template=bug-report.yml). В форме просят воспроизведение — от этого поля зависит, можно ли что-то сделать по отчёту; см. [как сообщить об ошибке](CONTRIBUTING.md#reporting-a-bug).
- **Предложения.** [Создайте запрос на новую возможность](https://github.com/bx-shef/b24-ui/issues/new?template=feature-request.yml).
- **Код.** [CONTRIBUTING.md](CONTRIBUTING.md) — настройка окружения, подробные руководства и то, чего CI ждёт от pull request. Как запустить репозиторий — в [руководстве по участию](https://b24-ui.bx-shef.by/docs/getting-started/contribution/).
- **README.** Правила оформления — [.github/contributing/readme.md](.github/contributing/readme.md).

> [!TIP]
> Правила для AI-ассистентов лежат в [`AGENTS.md`](AGENTS.md): файл подхватывают AI-агенты для программирования, он подсказывает устройство компонентов, темизацию, тесты и правила документации.

## Благодарности

- [nuxt/nuxt](https://github.com/nuxt/nuxt)
- [nuxt/ui](https://github.com/nuxt/ui)
- [unovue/reka-ui](https://github.com/unovue/reka-ui)
- [tailwindlabs/tailwindcss](https://github.com/tailwindlabs/tailwindcss)
- [vueuse/vueuse](https://github.com/vueuse/vueuse)

## Лицензия

[MIT](LICENSE). Исходный проект — [bitrix24/b24ui](https://github.com/bitrix24/b24ui).

---

<!-- bx-shef-family:start -->
## Другие проекты семейства

| Проект | Назначение |
| --- | --- |
| [Bitrix24 JS SDK](https://b24-js-sdk.bx-shef.by/) | Клиенты JavaScript и TypeScript для REST API Битрикс24. |
| [Иконки bx24](https://b24-icons.bx-shef.by/) | Коллекция иконок Битрикс24 для Iconify. |
| [Шаблоны Bitrix24 UI](https://b24-ui.bx-shef.by/templates/) | Демонстрационные проекты на Nuxt и Vue. |
<!-- bx-shef-family:end -->
