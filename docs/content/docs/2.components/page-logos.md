---
title: PageLogos
description: 'Ряд логотипов или картинок на странице: статично или бегущей строкой.'
category: page
keywords:
  - логотипы
  - клиенты
  - партнёры
  - бегущая строка
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/PageLogos.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/page-logos
---

## Использование {#usage}

Компонент PageLogos выводит ряд логотипов или картинок — клиентов, партнёров, интеграций.

::component-code
---
collapse: true
prettier: true
hide:
  - class
ignore:
  - items
props:
  items:
    - i-bx24-common-service-bitrix24
    - i-bx24-common-service-google
    - i-bx24-common-service-microsoft
    - i-bx24-common-service-apple
    - i-bx24-common-service-dropbox
    - i-bx24-common-service-yandex
  class: 'mb-10'
---
::

### Заголовок {#title}

Пропс `title` задаёт заголовок над логотипами.

::component-code
---
prettier: true
ignore:
  - items
hide:
  - class
props:
  title: 'Нам доверяют команды, которые работают в Битрикс24'
  items:
    - i-bx24-common-service-bitrix24
    - i-bx24-common-service-google
    - i-bx24-common-service-microsoft
    - i-bx24-common-service-apple
    - i-bx24-common-service-dropbox
    - i-bx24-common-service-yandex
  class: 'my-10'
---
::

::tip
Заголовок по умолчанию отрисовывается как `h2`. Чтобы изменить тег, передайте в пропс `as` объект, например `:as="{ title: 'h3' }"`{lang="ts-type"}. Корневой элемент задаётся так же: `:as="{ root: 'section', title: 'h3' }"`{lang="ts-type"}.
::

### Логотипы {#items}

Логотипы задают двумя способами:

1. Пропсом `items` — каждый элемент либо:
  - имя иконки Iconify (например, `i-bx24-common-service-bitrix24`), её выводит `B24Icon` ([иконки](/docs/getting-started/integrations/icons/nuxt/));
  - объект с `src` и `alt` — картинка, её выводит [Avatar](/docs/components/avatar/).
2. Слотом по умолчанию — содержимое целиком ваше.

::tabs{class="gap-0"}

::component-example{label="Пропс items"}
---
name: 'page-logos-with-items'
class: '[&>div]:my-10'
---
::

::component-example{label="Слот"}
---
name: 'page-logos-with-slot'
class: '[&>div]:my-10'
---
::

::

### Бегущая строка {#marquee}

Пропс `marquee` запускает логотипы бегущей строкой.

::component-code
---
prettier: true
ignore:
  - items
  - marquee
hide:
  - class
props:
  title: 'Нам доверяют команды, которые работают в Битрикс24'
  marquee: true
  items:
    - i-bx24-common-service-bitrix24
    - i-bx24-common-service-google
    - i-bx24-common-service-microsoft
    - i-bx24-common-service-apple
    - i-bx24-common-service-dropbox
    - i-bx24-common-service-yandex
  class: 'my-10'
---
::

::note{to="/docs/components/marquee/"}
В `marquee` можно передать объект с пропсами [Marquee](/docs/components/marquee/): скорость, направление, паузу при наведении.
::

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

## Тема {#theme}

:component-theme
