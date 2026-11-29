---
title: PageHero
description: Первый экран страницы с заголовком, описанием и кнопками действий.
category: page
keywords:
  - первый экран
  - заголовок
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/PageHero.vue
---

## Использование {#usage}

Передайте заголовок, описание и ссылки. Заголовок и действия располагаются по центру. На узких экранах кнопки переносятся на следующую строку.

```vue
<template>
  <B24PageHero
    title="Начало работы"
    description="Подключите библиотеку к проекту Nuxt."
    :links="[{ label: 'Документация', to: '/docs' }]"
  />
</template>
```

## Примеры {#examples}

Слот `links` позволяет задать собственные действия.

```vue
<template>
  <B24PageHero title="Шаблоны приложений">
    <template #links>
      <B24Button label="Посмотреть шаблоны" to="/templates" size="xl" />
    </template>
  </B24PageHero>
</template>
```

## API

### Props

:component-props

### Slots

:component-slots
