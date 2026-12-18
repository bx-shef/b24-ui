# Иконки

Иконки Bitrix24 — коллекция Iconify **`bx24`** (пакет `@bxshefby/icons-json`, каталог https://b24-icons.bx-shef.by).
У каждой иконки есть строковое имя `i-bx24-<набор>-<имя>` (в Iconify — `bx24:<набор>-<имя>`). Его принимают все пропсы
`icon` b24-ui и компонент `B24Icon`.

## Как найти иконку

1. **MCP-сервер b24-ui** (если подключён, https://b24-ui.bx-shef.by/mcp/):
   - `b24-ui-search-icons` — запрос по-русски («корзина», «галочка»), по-английски («trash», «check») или старым именем компонента («CheckLIcon»). Возвращает `name` (`i-bx24-…`), все варианты (наборы и размеры), темы и `legacy` — путь старого компонента `@bitrix24/b24icons-vue/<набор>/<Компонент>`.
   - `b24-ui-get-icon` — SVG одной иконки и примеры кода.
2. **Каталог** https://b24-icons.bx-shef.by — тот же поиск для человека; ссылка на иконку: `https://b24-icons.bx-shef.by/icons/<набор>-<имя>`.
3. **Без сети** — поиск из пакета коллекции:
   ```ts
   import { createSearch } from '@bxshefby/icons-json/search'
   import index from '@bxshefby/icons-json/search.json'
   const search = createSearch(index)
   search('корзина', { limit: 5 }).results
   // [{ name: 'common-service-cart', variants, themes, keywords, legacy: ['common-service/CartIcon', …] }]
   // name — без префикса: в Nuxt пишите i-bx24-<name>
   ```

Не придумывайте имена: берите их из поиска или из таблицы ниже. Несуществующее имя даёт пустое место, а не ошибку.

Размеры одной иконки — суффиксы `-l`, `-m`, `-s`, `-xs` (`outline-check-l`). Для кнопок и полей обычно `-l` или без суффикса.

## Как подключить

### В пропсах компонентов b24-ui (`icon`, `leading-icon`, `trailing-icon`, иконки в `items`)

Передавайте имя строкой, привязка `:icon` не нужна:

```vue
<template>
  <B24Button icon="i-bx24-outline-check-l" label="Готово" />
  <B24Icon name="i-bx24-outline-check-l" class="size-5" />
</template>
```

```ts
const items = [{ label: 'Изменить', icon: 'i-bx24-outline-edit-l' }]
```

- Иконка в шаблоне — `<B24Icon name="…" />` (в пропсе `name` та же строка).
- Строка проходит, только если это имя Iconify: строчные буквы, цифры, дефисы. Остальное b24-ui не рисует.
- Имя, собранное во время работы (`` `i-bx24-${name}` ``), в Nuxt перечислите в `icon.clientBundle.icons`: иначе иконки нет в клиентском бандле.

### Установка

Коллекция приходит вместе с b24-ui (`@bxshefby/icons-json` — его зависимость), отдельно ставить ничего не нужно. Нужна отдельно — вне b24-ui:

```bash
pnpm add @bxshefby/icons-json
```

- **Nuxt с `@nuxt/icon`** (если b24-ui не подключён): зарегистрируйте коллекцию и пишите `<Icon name="i-bx24-outline-check-l" />`.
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

| Задача | Имя `bx24` | Старый компонент |
|---|---|---|
| Закрыть, отменить | `i-bx24-outline-cross-l` | `outline/CrossLIcon` |
| Поиск | `i-bx24-main-search-2` | `main/Search2Icon` |
| Настройки | `i-bx24-outline-settings` | `outline/SettingsIcon` |
| Удалить | `i-bx24-outline-trashcan` | `outline/TrashcanIcon` |
| Редактировать | `i-bx24-outline-edit-l` | `outline/EditLIcon` |
| Добавить | `i-bx24-outline-plus-l` | `outline/PlusLIcon` |
| Готово, выбрано | `i-bx24-outline-check-l` | `outline/CheckLIcon` |
| Ещё действия (⋯) | `i-bx24-button-dots` | `button/DotsIcon` |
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

Старый компонент в таблице — путь после `@bitrix24/b24icons-vue/`: так выглядел импорт `import CrossLIcon from '@bitrix24/b24icons-vue/outline/CrossLIcon'`. В новом коде импортов иконок нет.

## Переход со старых компонентов

Для перевода явных импортов из `@bitrix24/b24icons-vue` запустите `npx @bxshefby/icons-migrate app` в типовом Nuxt 4 или
`npx @bxshefby/icons-migrate src` в типовом Vue/Vite. Если структура проекта отличается, подставьте реальный каталог исходников.
Первый запуск показывает отчёт. После его проверки повторите команду с `--write`. Пошаговый порядок и разбор `manual:`-замечаний — навык `bx24-icons-migration` из пакета
`@bxshefby/icons-migrate` (`node_modules/@bxshefby/icons-migrate/skills/bx24-icons-migration/SKILL.md`). Старое имя в новое
переводит `npx @bxshefby/icons-migrate lookup outline/CheckLIcon`. Пропсы b24-ui принимают и компонент старой библиотеки, поэтому проект
можно переводить по частям.

## Формат ответа на «подбери иконку»

- имя `bx24` и ссылка на каталог;
- минимальный пример `<B24Button icon="i-bx24-…" />`;
- если иконка нужна вне пропсов b24-ui и в проекте есть `@nuxt/icon` или `@iconify/vue` — пример со строкой.
