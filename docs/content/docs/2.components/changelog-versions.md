---
title: ChangelogVersions
description: 'Журнал изменений шкалой времени с полосой прокрутки слева.'
category: page
keywords:
  - журнал изменений
  - changelog
  - шкала времени
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/ChangelogVersions.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/changelog-versions
---

## Использование {#usage}

Компонент ChangelogVersions выводит записи [ChangelogVersion](/docs/components/changelog-version/) шкалой времени — из слота по умолчанию или из пропса `versions`.

```vue {2,8}
<template>
  <B24ChangelogVersions>
    <B24ChangelogVersion
      v-for="(version, index) in versions"
      :key="index"
      v-bind="version"
    />
  </B24ChangelogVersions>
</template>
```

### Записи {#versions}

Пропс `versions` — массив объектов с пропсами [ChangelogVersion](/docs/components/changelog-version/#props).

::component-code
---
collapse: true
ignore:
  - versions
external:
  - versions
externalTypes:
  - ChangelogVersionProps[]
hide:
  - class
props:
  versions:
    - title: 'Bitrix24 UI 2.18'
      description: 'Дерево, форма входа и блок призыва к действию.'
      image: /b24ui/assets/demo/b24rich_new.png
      date: 2026-11-30
      badge: v2.18.0
      b24ui:
        container: 'max-w-lg lg:ms-auto lg:me-0'
    - title: 'Bitrix24 UI 2.17'
      description: 'Оценка звёздами и выбор месяца и года в календаре.'
      image: /b24ui/assets/demo/communications-main.png.webp
      date: 2026-11-20
      badge: v2.17.0
      b24ui:
        container: 'max-w-lg lg:ms-auto lg:me-0'
    - title: 'Bitrix24 UI 2.16'
      description: 'Иконки из словаря и первый экран страницы.'
      image: /b24ui/assets/demo/hr_automation-main.png.webp
      date: 2026-11-10
      badge: v2.16.0
      b24ui:
        container: 'max-w-lg lg:ms-auto lg:me-0'
  class: 'w-full'
---
::

### Индикатор {#indicator}

Пропс `indicator` убирает полосу слева. По умолчанию — `true`.

::component-code
---
collapse: true
ignore:
  - versions
external:
  - versions
externalTypes:
  - ChangelogVersionProps[]
hide:
  - class
props:
  indicator: false
  versions:
    - title: 'Bitrix24 UI 2.18'
      description: 'Дерево, форма входа и блок призыва к действию.'
      image: /b24ui/assets/demo/b24rich_new.png
      date: 2026-11-30
      badge: v2.18.0
      b24ui:
        container: 'max-w-lg lg:ms-auto lg:me-0'
    - title: 'Bitrix24 UI 2.17'
      description: 'Оценка звёздами и выбор месяца и года в календаре.'
      image: /b24ui/assets/demo/communications-main.png.webp
      date: 2026-11-20
      badge: v2.17.0
      b24ui:
        container: 'max-w-lg lg:ms-auto lg:me-0'
    - title: 'Bitrix24 UI 2.16'
      description: 'Иконки из словаря и первый экран страницы.'
      image: /b24ui/assets/demo/hr_automation-main.png.webp
      date: 2026-11-10
      badge: v2.16.0
      b24ui:
        container: 'max-w-lg lg:ms-auto lg:me-0'
  class: 'w-full'
---
::

### Движение индикатора {#indicator-motion}

Пропс `indicator-motion` включает заполнение полосы при прокрутке. По умолчанию включён. В браузерах без поддержки CSS `animation-timeline: scroll()` видна только линия.

::component-code
---
collapse: true
ignore:
  - versions
external:
  - versions
externalTypes:
  - ChangelogVersionProps[]
hide:
  - class
items:
  indicatorMotion:
    - true
    - false
props:
  indicatorMotion: true
  versions:
    - title: 'Bitrix24 UI 2.18'
      description: 'Дерево, форма входа и блок призыва к действию.'
      image: /b24ui/assets/demo/b24rich_new.png
      date: 2026-11-30
      badge: v2.18.0
      b24ui:
        container: 'max-w-lg lg:ms-auto lg:me-0'
    - title: 'Bitrix24 UI 2.17'
      description: 'Оценка звёздами и выбор месяца и года в календаре.'
      image: /b24ui/assets/demo/communications-main.png.webp
      date: 2026-11-20
      badge: v2.17.0
      b24ui:
        container: 'max-w-lg lg:ms-auto lg:me-0'
    - title: 'Bitrix24 UI 2.16'
      description: 'Иконки из словаря и первый экран страницы.'
      image: /b24ui/assets/demo/hr_automation-main.png.webp
      date: 2026-11-10
      badge: v2.16.0
      b24ui:
        container: 'max-w-lg lg:ms-auto lg:me-0'
  class: 'w-full'
---
::

## Примеры {#examples}

::note
Пример берёт записи из [Nuxt Content](https://content.nuxt.com), но подойдёт любой источник данных.
::

### Страница журнала изменений {#within-a-page}

```vue [pages/changelog.vue]{10-17}
<script setup lang="ts">
const { data: versions } = await useAsyncData('versions', () => queryCollection('versions').all())
</script>

<template>
  <B24Page>
    <B24PageHero title="Журнал изменений" />

    <B24PageBody>
      <B24ChangelogVersions>
        <B24ChangelogVersion
          v-for="(version, index) in versions"
          :key="index"
          v-bind="version"
          :to="version.path"
        />
      </B24ChangelogVersions>
    </B24PageBody>
  </B24Page>
</template>
```

::tip
Пропс `to` здесь задан отдельно: у записей `@nuxt/content` адрес лежит в поле `path`.
::

### Липкий индикатор {#with-sticky-indicator}

Через пропс `b24ui` и слот `indicator` метку версии и дату слева можно закрепить при прокрутке:

::component-example
---
prettier: true
collapse: true
name: 'changelog-versions-sticky-example'
class: 'p-8'
props:
  class: 'w-full'
---
::

### Своя область прокрутки {#with-scroll-container}

По умолчанию полоса следит за прокруткой страницы. Передайте в `indicator` объект с `container`, чтобы использовать ближайший прокручиваемый родительский блок. Если между компонентом и указанным блоком есть другой прокручиваемый контейнер, браузер выберет ближайший.

```vue
<script setup lang="ts">
const scrollContainer = ref<HTMLElement>()
</script>

<template>
  <div ref="scrollContainer" class="max-h-96 overflow-y-auto">
    <B24ChangelogVersions v-if="scrollContainer" :indicator="{ container: scrollContainer }" />
  </div>
</template>
```

::warning
Блок `container` должен быть смонтирован раньше `B24ChangelogVersions`.
::

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

::tip
Внутри ChangelogVersions доступны все слоты [ChangelogVersion](/docs/components/changelog-version/#slots): с пропсом `versions` они передаются каждой записи вместе с `version`.

```vue{3-5}
<template>
  <B24ChangelogVersions :versions="versions">
    <template #body="{ version }">
      <MDC v-if="version.content" :value="version.content" />
    </template>
  </B24ChangelogVersions>
</template>
```
::

## Тема {#theme}

:component-theme
