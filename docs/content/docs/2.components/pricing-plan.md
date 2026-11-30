---
title: PricingPlan
description: 'Тарифный план для страницы с ценами: название, цена, состав и кнопка покупки.'
category: page
keywords:
  - тариф
  - цены
  - тарифный план
  - прайс
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/PricingPlan.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/pricing-plan
---

## Использование {#usage}

Компонент PricingPlan показывает один тариф: название, пояснение, цену, состав тарифа и кнопку покупки.

::code-preview

::b24-pricing-plan
---
title: 'Базовый'
description: 'Для небольшой команды, которая только начинает.'
price: '249 BYN'
discount: '199 BYN'
billing-cycle: '/мес.'
badge: 'Популярный'
features:
  - 'До 5 сотрудников'
  - 'Задачи и проекты'
  - 'CRM и воронки продаж'
  - 'Чаты и видеозвонки'
  - 'Поддержка по почте'
button:
  label: 'Купить'
  color: 'air-primary'
class: 'w-96'
---
::

::

::tip{to="/docs/components/pricing-plans/"}
Несколько тарифов в адаптивной сетке выводит компонент `PricingPlans`.
::

### Заголовок {#title}

Пропс `title` задаёт название тарифа.

::component-code
---
ignore:
  - class
props:
  title: 'Базовый'
  class: 'w-96'
---
::

::tip
Название по умолчанию — элемент `div`. Чтобы сделать его заголовком, передайте в `as` объект, например `:as="{ title: 'h3' }"`{lang="ts-type"}. Так же задаётся корневой элемент: `:as="{ root: 'section', title: 'h3' }"`{lang="ts-type"}.
::

### Описание {#description}

Пропс `description` задаёт пояснение под названием.

::component-code
---
hide:
  - class
ignore:
  - title
props:
  title: 'Базовый'
  description: 'Для небольшой команды, которая только начинает.'
  class: 'w-96'
---
::

### Бейдж {#badge}

Пропс `badge` выводит [Badge](/docs/components/badge/) рядом с названием.

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
props:
  title: 'Базовый'
  description: 'Для небольшой команды, которая только начинает.'
  badge: 'Популярный'
  class: 'w-96'
---
::

В объекте можно передать любые пропсы [Badge](/docs/components/badge/#props).

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
  - badge.label
  - badge.color
props:
  title: 'Базовый'
  description: 'Для небольшой команды, которая только начинает.'
  badge:
    label: 'Популярный'
    color: 'air-primary-success'
  class: 'w-96'
---
::

### Цена {#price}

Пропс `price` задаёт цену тарифа.

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
props:
  title: 'Базовый'
  description: 'Для небольшой команды, которая только начинает.'
  price: '249 BYN'
  class: 'w-96'
---
::

### Скидка {#discount}

Пропс `discount` задаёт цену со скидкой: она показывается рядом с прежней ценой, а прежняя — зачёркнутой.

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
props:
  title: 'Базовый'
  description: 'Для небольшой команды, которая только начинает.'
  price: '249 BYN'
  discount: '199 BYN'
  class: 'w-96'
---
::

### Период оплаты {#billing}

Пропсы `billing-cycle` и `billing-period` показывают условия оплаты рядом с ценой: `billing-cycle` — за какой срок цена, `billing-period` — как часто платят.

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
props:
  title: 'Базовый'
  description: 'Для небольшой команды, которая только начинает.'
  price: '9 BYN'
  billingCycle: '/мес.'
  billingPeriod: 'при оплате за год'
  class: 'w-96'
---
::

### Состав тарифа {#features}

Пропс `features` — массив строк — выводит список того, что входит в тариф:

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
  - price
props:
  title: 'Базовый'
  description: 'Для небольшой команды, которая только начинает.'
  price: '249 BYN'
  features:
    - 'До 5 сотрудников'
    - 'Задачи и проекты'
    - 'CRM и воронки продаж'
    - 'Чаты и видеозвонки'
    - 'Поддержка по почте'
  class: 'w-96'
---
::

::tip{to="/docs/getting-started/integrations/icons/nuxt/#set-of-icons"}
Значок по умолчанию — `success` из набора иконок интерфейса. Свой значок у пункта задаёт поле `icon`.
::

Можно передать и массив объектов с полями:

- `title: string`{lang="ts-type"}
- `icon?: IconProp`{lang="ts-type"}

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
  - price
  - features
props:
  title: 'Базовый'
  description: 'Для небольшой команды, которая только начинает.'
  price: '249 BYN'
  features:
    - title: 'До 5 сотрудников'
      icon: 'i-bx24-outline-person'
    - title: 'Задачи и проекты'
      icon: 'i-bx24-outline-task-list'
    - title: 'Поддержка по почте'
      icon: 'i-bx24-outline-info-circle'
  class: 'w-96'
---
::

### Кнопка {#button}

Пропс `button` с любыми пропсами [Button](/docs/components/button/) выводит кнопку внизу тарифа. По умолчанию кнопка `air-primary`, размера `lg`, на всю ширину.

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
  - price
  - features
props:
  title: 'Базовый'
  description: 'Для небольшой команды, которая только начинает.'
  price: '249 BYN'
  features:
    - 'До 5 сотрудников'
    - 'Задачи и проекты'
    - 'CRM и воронки продаж'
    - 'Чаты и видеозвонки'
    - 'Поддержка по почте'
  button:
    label: 'Купить'
  class: 'w-96'
---
::

::tip
Покупку запускает поле `onClick` объекта `button`.
::

### Вариант {#variant}

Пропс `variant` задаёт оформление тарифа. Варианты — те же поверхности дизайн-системы air, что у [PageCard](/docs/components/page-card/) и [PageCTA](/docs/components/page-cta/): `filled-*`, `tinted-*`, `outline-*`, `plain-*`, `selection`. По умолчанию `outline`.

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
  - price
  - features
  - button
props:
  title: 'Базовый'
  description: 'Для небольшой команды, которая только начинает.'
  price: '249 BYN'
  features:
    - 'До 5 сотрудников'
    - 'Задачи и проекты'
    - 'CRM и воронки продаж'
    - 'Чаты и видеозвонки'
    - 'Поддержка по почте'
  button:
    label: 'Купить'
  variant: 'tinted'
  class: 'w-96'
---
::

::note
В Nuxt UI варианты называются `solid`, `outline`, `soft` и `subtle`. Здесь общий с ними только `outline`; остальные заменены поверхностями air.
::

### Ориентация {#orientation}

Пропс `orientation` ставит тариф вертикально (`vertical`) или горизонтально (`horizontal`). По умолчанию `vertical`.

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
  - price
  - features
  - button
props:
  title: 'Базовый'
  description: 'Для небольшой команды, которая только начинает.'
  price: '249 BYN'
  features:
    - 'До 5 сотрудников'
    - 'Задачи и проекты'
    - 'CRM и воронки продаж'
    - 'Чаты и видеозвонки'
    - 'Поддержка по почте'
  button:
    label: 'Купить'
  orientation: horizontal
  class: 'w-full'
---
::

### Слоган {#tagline}

Пропс `tagline` выводит короткую фразу над ценой.

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
  - price
  - features
  - button
  - orientation
props:
  title: 'Базовый'
  description: 'Для небольшой команды, которая только начинает.'
  price: '249 BYN'
  features:
    - 'До 5 сотрудников'
    - 'Задачи и проекты'
    - 'CRM и воронки продаж'
    - 'Чаты и видеозвонки'
    - 'Поддержка по почте'
  button:
    label: 'Купить'
  orientation: horizontal
  tagline: 'Платите один раз — пользуетесь всегда'
  class: 'w-full'
---
::

### Условия {#terms}

Пропс `terms` выводит условия под кнопкой.

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
  - price
  - features
  - button
  - orientation
  - tagline
props:
  title: 'Базовый'
  description: 'Для небольшой команды, которая только начинает.'
  price: '249 BYN'
  features:
    - 'До 5 сотрудников'
    - 'Задачи и проекты'
    - 'CRM и воронки продаж'
    - 'Чаты и видеозвонки'
    - 'Поддержка по почте'
  button:
    label: 'Купить'
  orientation: horizontal
  tagline: 'Платите один раз — пользуетесь всегда'
  terms: 'Счёт и акт — по запросу.'
  class: 'w-full'
---
::

### Выделение {#highlight}

Пропс `highlight` обводит тариф рамкой основного цвета.

::component-code
---
prettier: true
hide:
  - class
ignore:
  - title
  - description
  - price
  - features
  - button
props:
  title: 'Базовый'
  description: 'Для небольшой команды, которая только начинает.'
  price: '249 BYN'
  features:
    - 'До 5 сотрудников'
    - 'Задачи и проекты'
    - 'CRM и воронки продаж'
    - 'Чаты и видеозвонки'
    - 'Поддержка по почте'
  button:
    label: 'Купить'
  highlight: true
  class: 'w-96'
---
::

### Увеличение {#scale}

Пропс `scale` делает тариф крупнее соседних.

::note{to="/docs/components/pricing-plans/#scale"}
Как это выглядит, удобнее смотреть в примере `scale` у PricingPlans: одиночный тариф сравнить не с чем.
::

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

## Тема {#theme}

:component-theme
