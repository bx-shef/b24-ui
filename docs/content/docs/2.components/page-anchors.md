---
title: PageAnchors
description: 'Список якорных ссылок на странице: иконка в рамке и подпись.'
category: page
keywords:
  - якоря
  - ссылки разделов
  - навигация по странице
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/PageAnchors.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/page-anchors
---

## Использование {#usage}

Компонент PageAnchors выводит список ссылок: на разделы документации, внешние ресурсы, релизы. Текущая ссылка выделена, у ссылки в новой вкладке — значок.

::component-code
---
collapse: true
prettier: true
ignore:
  - links
external:
  - links
externalTypes:
  - PageAnchor[]
props:
  links:
    - label: 'Документация'
      icon: 'i-bx24-outline-file'
      to: /docs/getting-started/
    - label: 'Компоненты'
      icon: 'i-bx24-outline-folder'
      to: /docs/components/
    - label: 'Шаблоны'
      icon: 'i-bx24-outline-screen'
      to: https://github.com/bx-shef/b24-ui/tree/main/playgrounds
      target: _blank
    - label: 'Релизы'
      icon: 'i-bx24-outline-tag'
      to: https://github.com/bx-shef/b24-ui/releases
      target: _blank
---
::

### Ссылки {#links}

Пропс `links` — массив объектов со свойствами:

- `label: string`{lang="ts-type"}
- `icon?: IconComponent`{lang="ts-type"}
- `class?: any`{lang="ts-type"}
- `b24ui?: { item?: ClassNameValue, link?: ClassNameValue, linkLabel?: ClassNameValue, linkLabelExternalIcon?: ClassNameValue, linkLeading?: ClassNameValue, linkLeadingIcon?: ClassNameValue }`{lang="ts-type"}

Можно передать любое свойство компонента [Link](/docs/components/link/#props), например `to`, `target` и другие.

::component-code
---
prettier: true
ignore:
  - links
external:
  - links
externalTypes:
  - PageAnchor[]
props:
  links:
    - label: 'Документация'
      icon: 'i-bx24-outline-file'
      to: /docs/getting-started/
    - label: 'Компоненты'
      icon: 'i-bx24-outline-folder'
      to: /docs/components/
    - label: 'Шаблоны'
      icon: 'i-bx24-outline-screen'
      to: https://github.com/bx-shef/b24-ui/tree/main/playgrounds
      target: _blank
    - label: 'Релизы'
      icon: 'i-bx24-outline-tag'
      to: https://github.com/bx-shef/b24-ui/releases
      target: _blank
---
::

::tip
`icon` — компонент иконки или имя Iconify из набора `bx24`, например `'i-bx24-outline-file'`.
::

## Примеры {#examples}

### В раскладке {#within-a-layout}

PageAnchors внутри [PageAside](/docs/components/page-aside/) выводит ссылки над навигацией по разделам ([NavigationMenu](/docs/components/navigation-menu/)).

```vue [layouts/docs.vue]{37}
<script setup lang="ts">
import type { NavigationMenuItem, PageAnchor } from '@bxshefby/b24ui-nuxt'

const navigation: NavigationMenuItem[] = [{
  label: 'Начало работы',
  to: '/docs/getting-started'
}, {
  label: 'Компоненты',
  to: '/docs/components'
}]

const links: PageAnchor[] = [{
  label: 'Документация',
  icon: 'i-bx24-outline-file',
  to: '/docs/getting-started'
}, {
  label: 'Компоненты',
  icon: 'i-bx24-outline-folder',
  to: '/docs/components'
}, {
  label: 'Шаблоны',
  icon: 'i-bx24-outline-screen',
  to: 'https://github.com/bx-shef/b24-ui/tree/main/playgrounds',
  target: '_blank'
}, {
  label: 'Релизы',
  icon: 'i-bx24-outline-tag',
  to: 'https://github.com/bx-shef/b24-ui/releases',
  target: '_blank'
}]
</script>

<template>
  <B24Page>
    <template #left>
      <B24PageAside>
        <B24PageAnchors :links="links" />

        <B24Separator type="dashed" />

        <B24NavigationMenu :items="navigation" orientation="vertical" />
      </B24PageAside>
    </template>

    <slot />
  </B24Page>
</template>
```

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

## Тема {#theme}

:component-theme
