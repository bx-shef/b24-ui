---
title: PageHero
description: 'Первый экран страницы: крупный заголовок, описание и кнопки действий.'
category: page
keywords:
  - первый экран
  - hero
  - заголовок страницы
  - лендинг
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/PageHero.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/page-hero
---

## Использование {#usage}

Компонент PageHero открывает страницу: оборачивает содержимое в [Container](/docs/components/container/) и при этом остаётся во всю ширину, поэтому под ним легко положить фон, изображение или узор. Иллюстрацию передайте в слот по умолчанию.

По умолчанию ориентация вертикальная: заголовок, описание и кнопки стоят по центру, а на узком экране кнопки переносятся на следующую строку.

::component-code
---
prettier: true
external:
  - links
externalTypes:
  - ButtonProps[]
ignore:
  - title
  - description
  - links
props:
  title: 'Bitrix24. Ваше рабочее пространство.'
  description: 'Единая платформа для команды и продаж: задачи, CRM и общение в одном окне.'
  links:
    - label: 'Начать'
      to: '/docs/getting-started/'
      color: 'air-primary'
    - label: 'Компоненты'
      to: '/docs/components/'
      color: 'air-secondary-accent-2'
---
::

### Заголовок {#title}

Пропс `title` задаёт заголовок первого экрана.

::component-code
---
props:
  title: 'Bitrix24. Ваше рабочее пространство.'
---
::

::tip
Заголовок по умолчанию отрисовывается как `h1`. Чтобы изменить тег, передайте в пропс `as` объект, например `:as="{ title: 'h2' }"`{lang="ts-type"}. Корневой элемент задаётся так же: `:as="{ root: 'section', title: 'h2' }"`{lang="ts-type"}.
::

### Описание {#description}

Пропс `description` задаёт описание под заголовком.

::component-code
---
prettier: true
ignore:
  - title
props:
  title: 'Bitrix24. Ваше рабочее пространство.'
  description: 'Единая платформа для команды и продаж: задачи, CRM и общение в одном окне.'
---
::

### Надзаголовок {#headline}

Пропс `headline` задаёт строку над заголовком.

::component-code
---
prettier: true
ignore:
  - title
  - description
props:
  title: 'Bitrix24. Ваше рабочее пространство.'
  description: 'Единая платформа для команды и продаж: задачи, CRM и общение в одном окне.'
  headline: 'Новый выпуск'
---
::

### Ссылки {#links}

Пропс `links` показывает под описанием список кнопок [Button](/docs/components/button/). Размер кнопок по умолчанию — `xl`.

::component-code
---
prettier: true
external:
  - links
externalTypes:
  - ButtonProps[]
ignore:
  - title
  - description
  - links
props:
  title: 'Bitrix24. Ваше рабочее пространство.'
  description: 'Единая платформа для команды и продаж: задачи, CRM и общение в одном окне.'
  links:
    - label: 'Начать'
      icon: 'i-bx24-main-play-circle'
      to: '/docs/getting-started/'
      color: 'air-primary'
    - label: 'Компоненты'
      trailingIcon: 'i-bx24-actions-arrow-to-the-right'
      to: '/docs/components/'
      color: 'air-secondary-accent-2'
---
::

### Ориентация {#orientation}

Пропс `orientation` ставит текст и слот по умолчанию рядом (`horizontal`) или друг под другом (`vertical`). По умолчанию `vertical`.

::component-code
---
prettier: true
external:
  - links
externalTypes:
  - ButtonProps[]
ignore:
  - title
  - description
  - headline
  - links
props:
  title: 'Bitrix24. Ваше рабочее пространство.'
  description: 'Единая платформа для команды и продаж: задачи, CRM и общение в одном окне.'
  headline: 'Новый выпуск'
  orientation: horizontal
  links:
    - label: 'Начать'
      icon: 'i-bx24-main-play-circle'
      to: '/docs/getting-started/'
      color: 'air-primary'
    - label: 'Компоненты'
      trailingIcon: 'i-bx24-actions-arrow-to-the-right'
      to: '/docs/components/'
      color: 'air-secondary-accent-2'
slots:
  default: |

    <img src="/b24ui/assets/demo/communications-main.png.webp" width="352" height="647" alt="Иллюстрация" class="w-full rounded-lg" loading="lazy" />
---

:img{src="/b24ui/assets/demo/communications-main.png.webp" width="352" height="647" alt="Иллюстрация" class="w-full rounded-lg" loading="lazy"}
::

### Обратный порядок {#reverse}

Пропс `reverse` меняет порядок слота по умолчанию на обратный.

::component-code
---
prettier: true
external:
  - links
externalTypes:
  - ButtonProps[]
ignore:
  - title
  - description
  - headline
  - links
props:
  title: 'Bitrix24. Ваше рабочее пространство.'
  description: 'Единая платформа для команды и продаж: задачи, CRM и общение в одном окне.'
  headline: 'Новый выпуск'
  orientation: horizontal
  reverse: true
  links:
    - label: 'Начать'
      icon: 'i-bx24-main-play-circle'
      to: '/docs/getting-started/'
      color: 'air-primary'
    - label: 'Компоненты'
      trailingIcon: 'i-bx24-actions-arrow-to-the-right'
      to: '/docs/components/'
      color: 'air-secondary-accent-2'
slots:
  default: |

    <img src="/b24ui/assets/demo/communications-main.png.webp" width="352" height="647" alt="Иллюстрация" class="w-full rounded-lg" loading="lazy" />
---

:img{src="/b24ui/assets/demo/communications-main.png.webp" width="352" height="647" alt="Иллюстрация" class="w-full rounded-lg" loading="lazy"}
::

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

## Тема {#theme}

:component-theme
