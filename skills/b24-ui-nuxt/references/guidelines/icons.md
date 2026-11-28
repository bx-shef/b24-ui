# Иконки

Иконки Bitrix24 — коллекция Iconify **`bx24`** (пакет `@bxshefby/icons-json`, каталог https://b24-icons.bx-shef.by).
У каждой иконки есть строковое имя `i-bx24-<набор>-<имя>` (в Iconify — `bx24:<набор>-<имя>`) и, для старых проектов,
Vue-компонент из `@bitrix24/b24icons-vue` с тем же рисунком.

## Как найти иконку

1. **MCP-сервер b24-ui** (если подключён, https://b24-ui.bx-shef.by/mcp/):
   - `b24-ui-search-icons` — запрос по-русски («корзина», «галочка»), по-английски («trash», «check») или старым именем компонента («CheckLIcon»). Возвращает `name` (`i-bx24-…`), все варианты (наборы и размеры), темы и `legacy` — путь компонента `@bitrix24/b24icons-vue/<набор>/<Компонент>`.
   - `b24-ui-get-icon` — SVG одной иконки и примеры кода.
2. **Каталог** https://b24-icons.bx-shef.by — тот же поиск для человека; ссылка на иконку: `https://b24-icons.bx-shef.by/icons/<набор>-<имя>`.
3. **Без сети** — поиск из пакета коллекции:
   ```ts
   import { createSearch } from '@bxshefby/icons-json/search'
   import index from '@bxshefby/icons-json/search.json'
   const search = createSearch(index)
   search('корзина', { limit: 5 }).results
   // [{ name: 'common-service-cart', variants, themes, keywords, legacy: ['common-service/CartIcon', …] }]
   // name — без префикса: в Nuxt пишите i-bx24-<name>; legacy — путь после @bitrix24/b24icons-vue/
   ```

Не придумывайте имена: берите их из поиска или из таблицы ниже. Несуществующее имя даёт пустое место, а не ошибку.

Размеры одной иконки — суффиксы `-l`, `-m`, `-s`, `-xs` (`outline-check-l`). Для кнопок и полей обычно `-l` или без суффикса.

## Как подключить

### В пропах компонентов b24-ui (`icon`, `leading-icon`, `trailing-icon`, иконки в `items`)

Сейчас пропы b24-ui принимают **компонент**: строку b24-ui отбрасывает (защита `isUnsafeIcon`).
Строковые иконки (`icon="i-bx24-outline-check-l"`) и отдельный компонент иконки появятся с bx-shef/b24-ui#69 — до тех пор
передавайте компонент из `legacy` результата поиска:

```vue
<script setup lang="ts">
import CheckLIcon from '@bitrix24/b24icons-vue/outline/CheckLIcon' // bx24: i-bx24-outline-check-l
</script>

<template>
  <B24Button :icon="CheckLIcon" label="Готово" />
  <CheckLIcon class="size-5" />
</template>
```

- Каждый компонент — экспорт **по умолчанию**: `import CheckLIcon from …`, не `import { CheckLIcon } from …`.
- В `:icon` передавайте сам компонент, не строку и не объект вроде `:icon="{ CheckLIcon }"`.
- В комментарии рядом с импортом пишите имя `bx24`: переход на строки после #69 сделает codemod, а читателю сразу видно, какая это иконка в каталоге.

### Отдельно от компонентов b24-ui

Строковое имя работает уже сейчас там, где иконку рисует Iconify:

- **Nuxt с `@nuxt/icon`**: зарегистрируйте коллекцию и пишите `<Icon name="i-bx24-outline-check-l" />`.
  ```ts
  // nuxt.config.ts
  import { icons as bx24 } from '@bxshefby/icons-json'
  export default defineNuxtConfig({ modules: ['@nuxt/icon'], icon: { customCollections: [bx24] } })
  ```
- **Vue (`@iconify/vue`)**: один раз при старте `addCollection(bx24)`, затем `<Icon icon="bx24:outline-check-l" />`.
  ```ts
  // main.ts
  import { addCollection } from '@iconify/vue'
  import { icons as bx24 } from '@bxshefby/icons-json'
  addCollection(bx24) // вся коллекция; только нужные — addCollection(getIcons(bx24, ['outline-check-l'])) из '@iconify/utils'
  ```

## Частые иконки

| Задача | Имя `bx24` | Компонент (до #69) |
|---|---|---|
| Закрыть, отменить | `i-bx24-outline-cross-l` | `outline/CrossLIcon` |
| Поиск | `i-bx24-main-search-2` | `main/Search2Icon` |
| Настройки | `i-bx24-outline-settings` | `outline/SettingsIcon` |
| Удалить | `i-bx24-outline-trashcan` | `outline/TrashcanIcon` |
| Редактировать | `i-bx24-outline-edit-l` | `outline/EditLIcon` |
| Добавить | `i-bx24-outline-plus-l` | `outline/PlusLIcon` |
| Готово, выбрано | `i-bx24-outline-check-l` | `outline/CheckLIcon` |
| Ещё действия (⋯) | `i-bx24-button-dots-black` | `button/DotsIcon` |
| Меню | `i-bx24-outline-hamburger-menu` | `outline/HamburgerMenuIcon` |
| Раскрыть | `i-bx24-outline-chevron-down-l` | `outline/ChevronDownLIcon` |
| Вперёд / назад | `i-bx24-outline-chevron-right-l`, `i-bx24-outline-chevron-left-l` | `outline/ChevronRightLIcon`, `outline/ChevronLeftLIcon` |
| Стрелка назад | `i-bx24-actions-arrow-to-the-left` | `actions/ArrowToTheLeftIcon` |
| Обновить | `i-bx24-actions-refresh-6` | `actions/Refresh6Icon` |
| Загрузка (крутится) | `i-bx24-animated-loader-wait` | `animated/LoaderWaitIcon` |
| Информация | `i-bx24-outline-info-circle` | `outline/InfoCircleIcon` |
| Предупреждение | `i-bx24-main-warning` | `main/WarningIcon` |
| Ошибка | `i-bx24-outline-alert` | `outline/AlertIcon` |
| Скачать / загрузить файл | `i-bx24-outline-download`, `i-bx24-outline-upload` | `outline/DownloadIcon`, `outline/UploadIcon` |
| Копировать | `i-bx24-outline-copy` | `outline/CopyIcon` |
| Ссылка | `i-bx24-outline-link` | `outline/LinkIcon` |
| Фильтр | `i-bx24-outline-filter` | `outline/FilterIcon` |
| Прикрепить | `i-bx24-outline-attach` | `outline/AttachIcon` |
| Календарь, дата | `i-bx24-outline-calendar` | `outline/CalendarIcon` |
| Время | `i-bx24-outline-clock` | `outline/ClockIcon` |
| Человек, профиль | `i-bx24-outline-person` | `outline/PersonIcon` |
| Уведомления | `i-bx24-outline-notification` | `outline/NotificationIcon` |
| Почта | `i-bx24-outline-mail` | `outline/MailIcon` |
| Главная | `i-bx24-outline-home` | `outline/HomeIcon` |
| Избранное | `i-bx24-outline-favorite` | `outline/FavoriteIcon` |
| Замок, доступ | `i-bx24-outline-lock-l` | `outline/LockLIcon` |
| Тег | `i-bx24-outline-tag` | `outline/TagIcon` |
| Светлая / тёмная тема | `i-bx24-outline-sun`, `i-bx24-outline-moon` | `outline/SunIcon`, `outline/MoonIcon` |

Компонент в таблице — путь после `@bitrix24/b24icons-vue/`: `import CrossLIcon from '@bitrix24/b24icons-vue/outline/CrossLIcon'`.

## Перевод проекта на строковые имена

Когда в проекте есть b24-ui с bx-shef/b24-ui#69 (или иконки рисует Nuxt UI / `@nuxt/icon`), компоненты переводятся на имена
`bx24` автоматически: `npx @bxshefby/icons-migrate src` (отчёт), затем `--write`. Пошаговый порядок и разбор
`manual:`-замечаний — навык `bx24-icons-migration` из пакета `@bxshefby/icons-migrate`
(`node_modules/@bxshefby/icons-migrate/skills/bx24-icons-migration/SKILL.md`). Одну иконку можно посмотреть так:
`npx @bxshefby/icons-migrate lookup outline/CheckLIcon`.

## Формат ответа на «подбери иконку»

- имя `bx24` и ссылка на каталог;
- строка импорта компонента и минимальный пример `<B24Button :icon>` (пока нет #69);
- если иконка нужна вне пропов b24-ui и в проекте есть `@nuxt/icon` или `@iconify/vue` — пример со строкой.
