# Раскладка лендинга

Публичные страницы — лендинг, блог, список изменений, тарифы — на оболочке Header + Main + Footer с компонентами Page.

## Когда использовать

- Маркетинговые сайты, страницы продуктов, сайты компаний
- Блог и страницы с контентом
- Тарифы, история изменений, портфолио
- Любая публичная страница, которая не дашборд и не документация

## Оболочка приложения

```vue [app.vue]
<script setup lang="ts">
import type { NavigationMenuItem } from '@bxshefby/b24ui-nuxt'

const items = computed<NavigationMenuItem[]>(() => [{
  label: 'Возможности',
  to: '#features'
}, {
  label: 'Тарифы',
  to: '/pricing'
}, {
  label: 'Блог',
  to: '/blog'
}])
</script>

<template>
  <B24App>
    <B24Header>
      <template #title>
        <Logo class="h-6 w-auto" />
      </template>

      <B24NavigationMenu :items="items" />

      <template #right>
        <B24ColorModeButton />
        <B24Button label="Войти" color="air-tertiary-no-accent" />
        <B24Button label="Оставить заявку" color="air-primary" />
      </template>

      <template #body>
        <B24NavigationMenu :items="items" orientation="vertical" class="-mx-2.5" />
      </template>
    </B24Header>

    <B24Main>
      <NuxtPage />
    </B24Main>

    <B24Footer>
      <template #left>
        <p class="text-description text-sm">© {{ new Date().getFullYear() }} Мебельная мастерская</p>
      </template>
      <template #right>
        <B24Button icon="i-bx24-social-github" color="air-tertiary-no-accent" to="https://github.com" target="_blank" aria-label="GitHub" />
      </template>
    </B24Footer>
  </B24App>
</template>
```

### Частые ошибки

- Забыли слот `#body` у `B24Header` — это содержимое мобильного меню. Без него у мобильных пользователей нет навигации.

## Страница лендинга

```vue [pages/index.vue]
<script setup lang="ts">
import type { ButtonProps, PageFeatureProps } from '@bxshefby/b24ui-nuxt'

const links: ButtonProps[] = [
  { label: 'Записаться на замер', to: '#request', color: 'air-primary', size: 'lg' },
  { label: 'Акция на монтаж', to: '/offers', color: 'air-secondary-accent-2', size: 'lg' }
]

const features: PageFeatureProps[] = [
  { title: 'Замер бесплатно', description: 'Мастер приедет в удобный день и снимет размеры.', icon: 'i-bx24-outline-calendar' },
  { title: 'Проект за 3 дня', description: 'Покажем эскиз и смету до начала работ.', icon: 'i-bx24-outline-palette' },
  { title: 'Монтаж под ключ', description: 'Соберём и установим кухню, вывезем упаковку.', icon: 'i-bx24-outline-check-l' }
]
</script>

<template>
  <B24PageHero
    headline="Кухни на заказ"
    title="Кухня по вашим размерам за 30 дней"
    description="От замера и проекта до монтажа и приёмки — с одним менеджером."
    :links="links"
  />

  <B24PageSection
    id="features"
    headline="Возможности"
    title="Всё для спокойного заказа"
    description="Каждый этап — с понятным сроком и ответственным."
    :features="features"
  />
</template>
```

`icon` — строковое имя из коллекции `bx24` (`i-bx24-…`): имена Iconify оригинальной библиотеки вроде `i-lucide-palette` здесь ни во что не разрешаются. См. [иконки](../guidelines/icons.md).

Основная кнопка — `B24Button` с `color="air-primary"` (синяя); без `color` кнопка получает `air-secondary-no-accent`. Остальные цвета — только из набора `air-*` темы (`src/runtime/theme/button.ts`), имена вариантов Nuxt UI (`primary`, `neutral`, `solid`) здесь не работают.

## Ключевые компоненты

- `B24PageHero` — первый экран: `headline`, `title`, `description`, `links` (кнопки), `orientation`, `reverse`.
- `B24PageSection` — раздел с надзаголовком, заголовком, описанием и сеткой `features`. Для якорных ссылок задайте `id`.
- `B24PageGrid` / `B24PageCard` — сетка карточек для преимуществ, отзывов и т. п.
- `B24PageFeature` — отдельное преимущество.
- `B24FooterColumns` — многоколоночный подвал с группами ссылок (используется внутри `B24Footer`).

## Вариации

### Чередующиеся разделы с преимуществами

```vue
<B24PageSection title="Замер и проект" orientation="horizontal">
  <img src="/measure.png" alt="Замерщик с планом кухни" />
</B24PageSection>

<B24PageSection title="Монтаж и приёмка" orientation="horizontal" reverse>
  <img src="/install.png" alt="Собранная кухня после монтажа" />
</B24PageSection>
```
