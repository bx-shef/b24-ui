---
title: ChangelogVersion
description: 'Запись журнала изменений: версия, дата, заголовок, описание, картинка и авторы.'
category: page
keywords:
  - журнал изменений
  - changelog
  - версия
  - релиз
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/ChangelogVersion.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/changelog-version
---

## Использование {#usage}

Компонент ChangelogVersion выводит одну запись журнала изменений элементом `<article>`: метку версии, дату, заголовок, описание, картинку и авторов. Слева, на широком экране, — дата и точка шкалы времени.

::code-preview

::b24-changelog-version
---
title: 'Bitrix24 UI 2.18'
description: 'Дерево, форма входа и блок призыва к действию — новые компоненты для страниц и приложений.'
image: '/b24ui/assets/demo/b24rich_new.png'
date: 2026-11-30
authors:
  - name: Команда Bitrix24 UI
    description: bx-shef
    avatar:
      src: '/b24ui/avatar/b24-logo.jpg'
      loading: lazy
    to: https://github.com/bx-shef/b24-ui
    target: _blank
to: 'https://github.com/bx-shef/b24-ui/releases'
target: '_blank'
class: 'w-full'
b24ui.container: 'max-w-lg lg:ms-auto lg:me-0'
---
::

::

::tip{to="/docs/components/changelog-versions/"}
Несколько записей шкалой времени с полосой прокрутки слева выводит [ChangelogVersions](/docs/components/changelog-versions/).
::

### Заголовок {#title}

Пропс `title` задаёт заголовок записи.

::component-code
---
prettier: true
hide:
  - class
  - b24ui
  - b24ui.container
props:
  title: 'Bitrix24 UI 2.18'
  class: 'w-full'
  b24ui.container: 'max-w-lg lg:ms-auto lg:me-0'
---
::

::tip
Заголовок по умолчанию отрисовывается как `h2`. Чтобы изменить тег, передайте в пропс `as` объект, например `:as="{ title: 'h3' }"`{lang="ts-type"}. Корневой элемент задаётся так же: `:as="{ root: 'div', title: 'h3' }"`{lang="ts-type"}.
::

### Описание {#description}

Пропс `description` задаёт описание записи.

::component-code
---
prettier: true
hide:
  - class
  - b24ui
  - b24ui.container
ignore:
  - title
props:
  title: 'Bitrix24 UI 2.18'
  description: 'Дерево, форма входа и блок призыва к действию — новые компоненты для страниц и приложений.'
  class: 'w-full'
  b24ui.container: 'max-w-lg lg:ms-auto lg:me-0'
---
::

### Дата {#date}

Пропс `date` задаёт дату записи: объект `Date` или строку.

::tip
Дата выводится в формате [текущего языка](/docs/getting-started/integrations/i18n/nuxt/) и в часовом поясе UTC, чтобы она совпала на сервере и в браузере.
::

::component-code
---
prettier: true
hide:
  - class
  - b24ui
  - b24ui.container
ignore:
  - title
  - description
props:
  title: 'Bitrix24 UI 2.18'
  description: 'Дерево, форма входа и блок призыва к действию — новые компоненты для страниц и приложений.'
  date: 2026-11-30
  class: 'w-full'
  b24ui.container: 'max-w-lg lg:ms-auto lg:me-0'
---
::

### Метка {#badge}

Пропс `badge` выводит [Badge](/docs/components/badge/) над заголовком — обычно номер версии.

::component-code
---
prettier: true
hide:
  - class
  - b24ui
  - b24ui.container
ignore:
  - title
  - description
props:
  title: 'Bitrix24 UI 2.18'
  description: 'Дерево, форма входа и блок призыва к действию — новые компоненты для страниц и приложений.'
  badge: 'v2.18.0'
  class: 'w-full'
  b24ui.container: 'max-w-lg lg:ms-auto lg:me-0'
---
::

Можно передать любой пропс [Badge](/docs/components/badge/#props), например цвет.

::component-code
---
prettier: true
hide:
  - class
  - b24ui
  - b24ui.container
ignore:
  - title
  - description
  - badge.label
  - badge.color
props:
  title: 'Bitrix24 UI 2.18'
  description: 'Дерево, форма входа и блок призыва к действию — новые компоненты для страниц и приложений.'
  badge:
    label: 'v2.18.0'
    color: 'air-primary'
  class: 'w-full'
  b24ui.container: 'max-w-lg lg:ms-auto lg:me-0'
---
::

### Картинка {#image}

Пропс `image` выводит картинку под описанием: строку с адресом или объект с атрибутами `<img>`.

::framework-only
#nuxt
:::note
Если установлен [`@nuxt/image`](/docs/getting-started/integrations/image/), вместо `img` используется `<NuxtImg>`.
:::
::

::component-code
---
prettier: true
hide:
  - class
  - b24ui
  - b24ui.container
ignore:
  - title
  - description
  - date
props:
  title: 'Bitrix24 UI 2.18'
  description: 'Дерево, форма входа и блок призыва к действию — новые компоненты для страниц и приложений.'
  date: 2026-11-30
  image: '/b24ui/assets/demo/b24rich_new.png'
  class: 'w-full'
  b24ui.container: 'max-w-lg lg:ms-auto lg:me-0'
---
::

### Авторы {#authors}

Пропс `authors` выводит авторов компонентом [User](/docs/components/user/) — массив объектов с полями:

- `name?: string`{lang="ts-type"}
- `description?: string`{lang="ts-type"}
- `avatar?: Omit<AvatarProps, 'size'>`{lang="ts-type"}
- `chip?: boolean | Omit<ChipProps, 'size' | 'inset'>`{lang="ts-type"}
- `size?: UserProps['size']`{lang="ts-type"}
- `orientation?: UserProps['orientation']`{lang="ts-type"}

Можно передать любой пропс [Link](/docs/components/link/#props), например `to` и `target`.

::component-code
---
prettier: true
hide:
  - class
  - b24ui
  - b24ui.container
external:
  - authors
externalTypes:
  - UserProps[]
ignore:
  - title
  - description
  - date
  - image
  - authors
props:
  title: 'Bitrix24 UI 2.18'
  description: 'Дерево, форма входа и блок призыва к действию — новые компоненты для страниц и приложений.'
  date: 2026-11-30
  image: '/b24ui/assets/demo/b24rich_new.png'
  authors:
    - name: Команда Bitrix24 UI
      description: bx-shef
      avatar:
        src: '/b24ui/avatar/b24-logo.jpg'
        loading: lazy
      to: https://github.com/bx-shef/b24-ui
      target: _blank
  class: 'w-full'
  b24ui.container: 'max-w-lg lg:ms-auto lg:me-0'
---
::

### Ссылка {#link}

Можно передать любой пропс [`<NuxtLink>`](https://nuxt.com/docs/api/components/nuxt-link), например `to`, `target`, `rel`. Ссылкой становятся заголовок и картинка.

::component-code
---
prettier: true
hide:
  - class
  - b24ui
  - b24ui.container
ignore:
  - title
  - description
  - date
  - image
  - target
props:
  title: 'Bitrix24 UI 2.18'
  description: 'Дерево, форма входа и блок призыва к действию — новые компоненты для страниц и приложений.'
  date: 2026-11-30
  image: '/b24ui/assets/demo/b24rich_new.png'
  to: 'https://github.com/bx-shef/b24-ui/releases'
  target: _blank
  class: 'w-full'
  b24ui.container: 'max-w-lg lg:ms-auto lg:me-0'
---
::

### Индикатор {#indicator}

Пропс `indicator` убирает точку и дату слева. По умолчанию — `true`.

::component-code
---
prettier: true
hide:
  - class
  - b24ui
  - b24ui.container
ignore:
  - title
  - description
  - date
  - image
props:
  title: 'Bitrix24 UI 2.18'
  description: 'Дерево, форма входа и блок призыва к действию — новые компоненты для страниц и приложений.'
  date: 2026-11-30
  image: '/b24ui/assets/demo/b24rich_new.png'
  indicator: false
  class: 'w-full'
  b24ui.container: 'max-w-lg lg:ms-auto lg:me-0'
---
::

::note
Без индикатора дата выводится над заголовком.
::

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

## Тема {#theme}

:component-theme
