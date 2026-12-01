---
title: ContentNavigation
description: 'Навигация по страницам в виде аккордеона: разделы документации и вложенные ссылки.'
category: content
keywords:
  - навигация по документации
  - боковое меню
  - дерево страниц
  - sidebar navigation
framework: nuxt
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/content/ContentNavigation.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/content-navigation
---

::warning{to="/docs/getting-started/integrations/content/"}
Компонент доступен, только если установлен модуль `@nuxt/content`.
::

## Использование {#usage}

Пропс `navigation` принимает `navigation`{lang="ts-type"} — то, что возвращает запрос навигации приложения.

::component-example
---
name: 'content-navigation-example'
class: 'h-96 overflow-y-auto'
overflowHidden: true
props:
  class: 'w-full'
---
::

### Тип {#type}

Пропс `type` со значением `single` оставляет открытым только один раздел. По умолчанию — `multiple`.

::component-code{prefix="content"}
---
prettier: true
collapse: true
external:
  - navigation
externalTypes:
  - ContentNavigationLink[]
items:
  type:
  - 'single'
  - 'multiple'
hide:
  - class
  - navigation
props:
  class: 'w-full'
  type: 'single'
  navigation:
    - title: 'Руководство'
      icon: 'i-bx24-crm-book-open'
      path: '#getting-started'
      children:
        - title: 'Введение'
          path: '#introduction'
          active: true
        - title: 'Установка'
          path: '#installation'
    - title: 'Композаблы'
      icon: 'i-bx24-outline-database'
      path: '#composables'
      children:
        - title: 'defineShortcuts'
          path: '#defineshortcuts'
        - title: 'useOverlay'
          path: '#useoverlay'
---
::

### Цвет {#color}

Пропс `color` задаёт цвет активной ссылки.

::component-code{prefix="content"}
---
prettier: true
collapse: true
external:
  - navigation
externalTypes:
  - ContentNavigationLink[]
hide:
  - class
  - navigation
props:
  class: 'w-full'
  color: 'air-primary-success'
  navigation:
    - title: 'Руководство'
      icon: 'i-bx24-crm-book-open'
      path: '#getting-started'
      children:
        - title: 'Введение'
          path: '#introduction'
          active: true
        - title: 'Установка'
          path: '#installation'
    - title: 'Композаблы'
      icon: 'i-bx24-outline-database'
      path: '#composables'
      children:
        - title: 'defineShortcuts'
          path: '#defineshortcuts'
        - title: 'useOverlay'
          path: '#useoverlay'
---
::

### Вариант {#variant}

Пропс `variant` меняет вид ссылок: `pill` — активная ссылка на подложке, `link` — без подложки.

::component-code{prefix="content"}
---
prettier: true
collapse: true
external:
  - navigation
externalTypes:
  - ContentNavigationLink[]
items:
  variant:
  - 'link'
  - 'pill'
hide:
  - class
  - navigation
props:
  class: 'w-full'
  variant: 'link'
  navigation:
    - title: 'Руководство'
      icon: 'i-bx24-crm-book-open'
      path: '#getting-started'
      children:
        - title: 'Введение'
          path: '#introduction'
          active: true
        - title: 'Установка'
          path: '#installation'
    - title: 'Композаблы'
      icon: 'i-bx24-outline-database'
      path: '#composables'
      children:
        - title: 'defineShortcuts'
          path: '#defineshortcuts'
        - title: 'useOverlay'
          path: '#useoverlay'
---
::

### Подсветка {#highlight}

Пропс `highlight` рисует линию рядом с активной ссылкой.

Пропс `highlight-color` задаёт цвет линии. По умолчанию он равен `color`.

::component-code{prefix="content"}
---
prettier: true
collapse: true
external:
  - navigation
externalTypes:
  - ContentNavigationLink[]
hide:
  - class
  - navigation
props:
  class: 'w-full'
  highlight: true
  highlightColor: 'air-primary'
  color: 'air-primary'
  variant: 'pill'
  navigation:
    - title: 'Руководство'
      icon: 'i-bx24-crm-book-open'
      path: '#getting-started'
      children:
        - title: 'Введение'
          path: '#introduction'
          active: true
        - title: 'Установка'
          path: '#installation'
    - title: 'Композаблы'
      icon: 'i-bx24-outline-database'
      path: '#composables'
      children:
        - title: 'defineShortcuts'
          path: '#defineshortcuts'
        - title: 'useOverlay'
          path: '#useoverlay'
---
::

### Значок раскрытия {#trailing-icon}

Пропс `trailing-icon` задаёт [иконку](https://bitrix24.github.io/b24icons/icons/) у разделов с вложенными ссылками. По умолчанию — `i-bx24-outline-chevron-down-l`.

::component-code{prefix="content"}
---
prettier: true
collapse: true
external:
  - navigation
externalTypes:
  - ContentNavigationLink[]
hide:
  - class
  - navigation
props:
  class: 'w-full'
  trailingIcon: 'i-bx24-actions-arrow-to-the-top'
  navigation:
    - title: 'Руководство'
      icon: 'i-bx24-crm-book-open'
      path: '#getting-started'
      children:
        - title: 'Введение'
          path: '#introduction'
          active: true
        - title: 'Установка'
          path: '#installation'
    - title: 'Композаблы'
      icon: 'i-bx24-outline-database'
      path: '#composables'
      children:
        - title: 'defineShortcuts'
          path: '#defineshortcuts'
        - title: 'useOverlay'
          path: '#useoverlay'
---
::

::tip{to="/docs/getting-started/integrations/icons/nuxt/#set-of-icons"}
Значок по умолчанию — ключ `chevronDown` набора иконок.
::

## Примеры {#examples}

### В макете {#within-a-layout}

Компонент ставится в [PageAside](/docs/components/page-aside/) макета и показывает навигацию по страницам:

```vue [layouts/docs.vue]{11}
<script setup lang="ts">
import type { ContentNavigationItem } from '@nuxt/content'

const navigation = inject<Ref<ContentNavigationItem[]>>('navigation')
</script>

<template>
  <B24Page>
    <template #left>
      <B24PageAside>
        <B24ContentNavigation :navigation="navigation" highlight />
      </B24PageAside>
    </template>

    <slot />
  </B24Page>
</template>
```

### В шапке {#within-a-header}

В слоте `body` компонента [Header](/docs/components/header/) навигация видна на телефоне:

```vue [components/Header.vue]{9-11}
<script setup lang="ts">
import type { ContentNavigationItem } from '@nuxt/content'

const navigation = inject<Ref<ContentNavigationItem[]>>('navigation')
</script>

<template>
  <B24Header>
    <template #body>
      <B24ContentNavigation :navigation="navigation" highlight />
    </template>
  </B24Header>
</template>
```

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

### События {#emits}

:component-emits

## Тема {#theme}

:component-theme
