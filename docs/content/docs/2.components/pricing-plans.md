---
title: PricingPlans
description: 'Список тарифов в адаптивной сетке.'
category: page
keywords:
  - тарифы
  - цены
  - сетка тарифов
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/PricingPlans.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/pricing-plans
---

## Использование {#usage}

Компонент PricingPlans раскладывает тарифы [PricingPlan](/docs/components/pricing-plan/) сеткой — из слота по умолчанию или из пропса `plans`.

```vue {2,8}
<template>
  <B24PricingPlans>
    <B24PricingPlan
      v-for="(plan, index) in plans"
      :key="index"
      v-bind="plan"
    />
  </B24PricingPlans>
</template>
```

::tip
Число колонок сетки считается по числу тарифов — и с пропсом `plans`, и со слотом по умолчанию.
::

### Тарифы {#plans}

Пропс `plans` — массив объектов с пропсами [PricingPlan](/docs/components/pricing-plan/#props).

::component-code
---
collapse: true
ignore:
  - plans
external:
  - plans
externalTypes:
  - PricingPlanProps[]
props:
  plans:
    - title: 'Базовый'
      description: 'Для небольшой команды.'
      price: '249 BYN'
      features:
        - 'До 5 сотрудников'
        - 'Задачи и CRM'
      button:
        label: 'Купить'
    - title: 'Стандартный'
      description: 'Для растущего отдела продаж.'
      price: '499 BYN'
      features:
        - 'До 50 сотрудников'
        - 'Всё из тарифа «Базовый»'
      button:
        label: 'Купить'
    - title: 'Профессиональный'
      description: 'Для компании с несколькими отделами.'
      price: '999 BYN'
      features:
        - 'До 100 сотрудников'
        - 'Всё из тарифа «Стандартный»'
      button:
        label: 'Купить'
---
::

### Ориентация {#orientation}

Пропс `orientation` ставит тарифы в ряд (`horizontal`) или друг под другом (`vertical`). По умолчанию `horizontal`.

::component-code
---
collapse: true
hide:
  - class
ignore:
  - plans
external:
  - plans
externalTypes:
  - PricingPlanProps[]
props:
  orientation: vertical
  plans:
    - title: 'Базовый'
      description: 'Для небольшой команды.'
      price: '249 BYN'
      features:
        - 'До 5 сотрудников'
        - 'Задачи и CRM'
      button:
        label: 'Купить'
    - title: 'Стандартный'
      description: 'Для растущего отдела продаж.'
      price: '499 BYN'
      features:
        - 'До 50 сотрудников'
        - 'Всё из тарифа «Базовый»'
      button:
        label: 'Купить'
    - title: 'Профессиональный'
      description: 'Для компании с несколькими отделами.'
      price: '999 BYN'
      features:
        - 'До 100 сотрудников'
        - 'Всё из тарифа «Стандартный»'
      button:
        label: 'Купить'
  class: 'w-full'
---
::

::tip
С пропсом `plans` ориентация самих тарифов обратная: в ряду (`horizontal`) каждый тариф вертикальный, в столбце (`vertical`) — горизонтальный.
::

### Без зазора {#compact}

Пропс `compact` убирает зазор между тарифами, когда один из них увеличен.

::component-code
---
collapse: true
ignore:
  - plans
  - compact
external:
  - plans
externalTypes:
  - PricingPlanProps[]
class: 'p-8'
props:
  compact: true
  plans:
    - title: 'Базовый'
      description: 'Для небольшой команды.'
      price: '249 BYN'
      features:
        - 'До 5 сотрудников'
        - 'Задачи и CRM'
      button:
        label: 'Купить'
    - title: 'Стандартный'
      description: 'Для растущего отдела продаж.'
      price: '499 BYN'
      scale: true
      features:
        - 'До 50 сотрудников'
        - 'Всё из тарифа «Базовый»'
      button:
        label: 'Купить'
    - title: 'Профессиональный'
      description: 'Для компании с несколькими отделами.'
      price: '999 BYN'
      features:
        - 'До 100 сотрудников'
        - 'Всё из тарифа «Стандартный»'
      button:
        label: 'Купить'
---
::

### Увеличение {#scale}

Пропс `scale` расширяет зазор между тарифами, чтобы увеличенный тариф не наезжал на соседние.

::component-code
---
collapse: true
ignore:
  - plans
  - scale
external:
  - plans
externalTypes:
  - PricingPlanProps[]
class: 'p-8'
props:
  scale: true
  plans:
    - title: 'Базовый'
      description: 'Для небольшой команды.'
      price: '249 BYN'
      features:
        - 'До 5 сотрудников'
        - 'Задачи и CRM'
      button:
        label: 'Купить'
    - title: 'Стандартный'
      description: 'Для растущего отдела продаж.'
      price: '499 BYN'
      scale: true
      features:
        - 'До 50 сотрудников'
        - 'Всё из тарифа «Базовый»'
      button:
        label: 'Купить'
    - title: 'Профессиональный'
      description: 'Для компании с несколькими отделами.'
      price: '999 BYN'
      features:
        - 'До 100 сотрудников'
        - 'Всё из тарифа «Стандартный»'
      button:
        label: 'Купить'
---
::

## Примеры {#examples}

### На странице {#within-a-page}

Страница с ценами из PricingPlans:

```vue [pages/pricing/index.vue]{11}
<script setup lang="ts">
const { data: plans } = await useAsyncData('plans', () => queryCollection('plans').all())
</script>

<template>
  <B24Page>
    <B24PageHero title="Цены" />

    <B24PageBody>
      <B24Container>
        <B24PricingPlans :plans="plans" />
      </B24Container>
    </B24PageBody>
  </B24Page>
</template>
```

::note
Здесь `plans` загружает `queryCollection` модуля `@nuxt/content`; подойдёт любой источник данных.
::

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

## Тема {#theme}

:component-theme
