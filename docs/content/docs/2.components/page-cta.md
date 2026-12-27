---
title: PageCTA
description: 'Блок призыва к действию: заголовок, пояснение, кнопки и иллюстрация рядом.'
category: page
keywords:
  - призыв к действию
  - cta
  - блок с кнопками
  - лендинг
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/PageCTA.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/page-cta
---

## Использование {#usage}

Компонент PageCTA — блок, который зовёт к действию: попробовать, подключить, написать. Слева или сверху — заголовок, пояснение и кнопки, в слоте по умолчанию — иллюстрация.

::component-code{slug="page-CTA"}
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
  title: 'Готовы перевести команду в Битрикс24?'
  description: 'Задачи, CRM, чаты и звонки в одном окне. Подключите сотрудников за один день и начните работать вместе.'
  orientation: horizontal
  links:
    - label: 'Попробовать бесплатно'
      color: 'air-primary'
    - label: 'Узнать больше'
      color: 'air-tertiary'
slots:
  default: |

    <img src="/b24ui/assets/demo/communications-main.png.webp" width="352" height="647" alt="Иллюстрация" class="w-full rounded-lg" loading="lazy" />
---

:img{src="/b24ui/assets/demo/communications-main.png.webp" width="352" height="647" alt="Иллюстрация" class="w-full rounded-lg" loading="lazy"}
::

Блок кладут прямо на страницу или внутрь [PageSection](/docs/components/page-section/):

```vue {4,8-10}
<template>
  <B24PageHero />

  <B24PageCTA class="rounded-none" />

  <B24PageSection />

  <B24PageSection :b24ui="{ container: 'px-0' }">
    <B24PageCTA class="rounded-none sm:rounded-(--ui-border-radius-xl)" />
  </B24PageSection>

  <B24PageSection />
</template>
```

::tip
Классы `px-0` и `rounded-none` растягивают блок до краёв экрана на телефоне.
::

### Заголовок {#title}

Пропс `title` задаёт заголовок блока.

::component-code{slug="page-CTA"}
---
props:
  title: 'Готовы перевести команду в Битрикс24?'
---
::

::tip
Заголовок по умолчанию отрисовывается как `h2`. Чтобы изменить тег, передайте в пропс `as` объект, например `:as="{ title: 'h3' }"`{lang="ts-type"}. Корневой элемент задаётся так же: `:as="{ root: 'section', title: 'h3' }"`{lang="ts-type"}.
::

### Описание {#description}

Пропс `description` задаёт пояснение под заголовком.

::component-code{slug="page-CTA"}
---
prettier: true
ignore:
  - title
props:
  title: 'Готовы перевести команду в Битрикс24?'
  description: 'Задачи, CRM, чаты и звонки в одном окне. Подключите сотрудников за один день и начните работать вместе.'
---
::

### Ссылки {#links}

Пропс `links` показывает под пояснением список кнопок [Button](/docs/components/button/). Размер кнопок по умолчанию — `lg`.

Для стрелки после текста задайте `trailingIcon` у нужной ссылки. Кнопка сама учтёт сторону иконки при расчёте [отступов](/docs/components/button/#trailing-icon).

::component-code{slug="page-CTA"}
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
  title: 'Готовы перевести команду в Битрикс24?'
  description: 'Задачи, CRM, чаты и звонки в одном окне. Подключите сотрудников за один день и начните работать вместе.'
  links:
    - label: 'Попробовать бесплатно'
      color: 'air-primary'
    - label: 'Узнать больше'
      trailingIcon: 'i-bx24-outline-arrow-right-l'
      color: 'air-tertiary'
---
::

### Вариант :badge{label="Soon" class="align-text-top"} {#variant}

Пропс `variant` задаёт оформление блока. Варианты — те же поверхности дизайн-системы air, что у [PageCard](/docs/components/page-card/) и [Card](/docs/components/card/): `filled-*`, `tinted-*`, `outline-*`, `plain-*`, `selection`. По умолчанию `outline`. На поверхностях `tinted` и `tinted-alt` у кнопки `air-secondary`, расположенной непосредственно в группе ссылок, есть внутренняя обводка в цвет текста. Она отделяет кнопку от подложки и сохраняет её размер.

::component-code{slug="page-CTA"}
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
  title: 'Готовы перевести команду в Битрикс24?'
  description: 'Задачи, CRM, чаты и звонки в одном окне. Подключите сотрудников за один день и начните работать вместе.'
  variant: tinted
  links:
    - label: 'Попробовать бесплатно'
      color: 'air-primary'
    - label: 'Узнать больше'
      trailingIcon: 'i-bx24-actions-arrow-to-the-right'
      color: 'air-secondary'
---
::

::note
В Nuxt UI варианты называются `solid`, `outline`, `soft`, `subtle` и `naked`. Здесь общий с ними только `outline`; остальные заменены поверхностями air.
::

### Ориентация {#orientation}

Пропс `orientation` ставит текст и слот по умолчанию рядом (`horizontal`) или друг под другом (`vertical`). По умолчанию `vertical`.

::component-code{slug="page-CTA"}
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
  title: 'Готовы перевести команду в Битрикс24?'
  description: 'Задачи, CRM, чаты и звонки в одном окне. Подключите сотрудников за один день и начните работать вместе.'
  orientation: horizontal
  links:
    - label: 'Попробовать бесплатно'
      color: 'air-primary'
    - label: 'Узнать больше'
      trailingIcon: 'i-bx24-actions-arrow-to-the-right'
      color: 'air-tertiary'
slots:
  default: |

    <img src="/b24ui/assets/demo/communications-main.png.webp" width="352" height="647" alt="Иллюстрация" class="w-full rounded-lg" loading="lazy" />
---

:img{src="/b24ui/assets/demo/communications-main.png.webp" width="352" height="647" alt="Иллюстрация" class="w-full rounded-lg" loading="lazy"}
::

### Обратный порядок {#reverse}

Пропс `reverse` меняет порядок слота по умолчанию на обратный.

::component-code{slug="page-CTA"}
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
  title: 'Готовы перевести команду в Битрикс24?'
  description: 'Задачи, CRM, чаты и звонки в одном окне. Подключите сотрудников за один день и начните работать вместе.'
  orientation: horizontal
  reverse: true
  links:
    - label: 'Попробовать бесплатно'
      color: 'air-primary'
    - label: 'Узнать больше'
      trailingIcon: 'i-bx24-actions-arrow-to-the-right'
      color: 'air-tertiary'
slots:
  default: |

    <img src="/b24ui/assets/demo/communications-main.png.webp" width="352" height="647" alt="Иллюстрация" class="w-full rounded-lg" loading="lazy" />
---

:img{src="/b24ui/assets/demo/communications-main.png.webp" width="352" height="647" alt="Иллюстрация" class="w-full rounded-lg" loading="lazy"}
::

## API

### Пропсы {#props}

:component-props{slug="page-CTA"}

### Слоты {#slots}

:component-slots{slug="page-CTA"}

## Тема {#theme}

:component-theme{slug="page-CTA"}
