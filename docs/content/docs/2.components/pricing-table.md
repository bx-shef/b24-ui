---
title: PricingTable
description: 'Таблица тарифов со сравнением возможностей: таблица на широком экране, карточки на узком.'
category: page
keywords:
  - таблица тарифов
  - сравнение тарифов
  - цены
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/PricingTable.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/pricing-table
---

## Использование {#usage}

Компонент PricingTable сравнивает тарифы по возможностям. На широком экране это таблица — тарифы в шапке, возможности по разделам в строках; на узком — карточки тарифов друг под другом.

::code-preview

::b24-pricing-table
---
tiers:
  - id: 'basic'
    title: 'Базовый'
    description: 'Для небольшой команды.'
    price: '249 BYN'
    billingCycle: '/мес.'
    billingPeriod: 'при оплате за год'
    badge: 'Популярный'
    button:
      label: 'Купить'
      color: 'air-secondary-accent'
  - id: 'standard'
    title: 'Стандартный'
    description: 'Для растущего отдела продаж.'
    price: '499 BYN'
    billingCycle: '/мес.'
    billingPeriod: 'при оплате за год'
    button:
      label: 'Купить'
    highlight: true
  - id: 'enterprise'
    title: 'Энтерпрайз'
    description: 'Для крупной компании.'
    price: 'По запросу'
    button:
      label: 'Связаться с отделом продаж'
      color: 'air-tertiary'
sections:
  - title: 'Возможности'
    features:
      - title: 'Сотрудников'
        tiers:
          basic: '5'
          standard: '50'
          enterprise: 'Без ограничений'
      - title: 'Задачи и проекты'
        tiers:
          basic: true
          standard: true
          enterprise: true
      - title: 'CRM и воронки продаж'
        tiers:
          basic: true
          standard: true
          enterprise: true
      - title: 'Хранилище'
        tiers:
          basic: '5 ГБ'
          standard: '100 ГБ'
          enterprise: '3 ТБ'
      - title: 'Поддержка'
        tiers:
          basic: 'Почта'
          standard: 'Приоритетная'
          enterprise: 'Круглосуточно'
  - title: 'Безопасность'
    features:
      - title: 'Единый вход (SSO)'
        tiers:
          basic: false
          standard: true
          enterprise: true
      - title: 'Журнал действий'
        tiers:
          basic: false
          standard: true
          enterprise: true
      - title: 'Свой сервер'
        tiers:
          basic: false
          standard: false
          enterprise: true
---
::

::

### Тарифы {#tiers}

Пропс `tiers` — массив объектов, по одному на тариф. Поля тарифа:

- `id: string`{lang="ts-type"} — код тарифа, обязателен
- `title?: string`{lang="ts-type"} — название
- `description?: string`{lang="ts-type"} — короткое пояснение
- `price?: string`{lang="ts-type"} — цена (например, «99 BYN», «Бесплатно»)
- `discount?: string`{lang="ts-type"} — цена со скидкой; `price` тогда показывается зачёркнутой (например, «79 BYN»)
- `billingCycle?: string`{lang="ts-type"} — за какой срок цена (например, «/мес.», «/место/мес.»)
- `billingPeriod?: string`{lang="ts-type"} — как часто платят (например, «при оплате за год»)
- `badge?: string | BadgeProps`{lang="ts-type"} — бейдж рядом с названием, по умолчанию `{ color: 'air-secondary' }`{lang="ts-type"}
- `button?: ButtonProps`{lang="ts-type"} — кнопка, по умолчанию `{ size: 'lg', block: true, color: 'air-primary' }`{lang="ts-type"}
- `highlight?: boolean`{lang="ts-type"} — выделить тариф как рекомендуемый

::component-code
---
prettier: true
collapse: true
external:
  - tiers
externalTypes:
  - PricingTableTier[]
hide:
  - class
ignore:
  - tiers
props:
  tiers:
    - id: 'basic'
      title: 'Базовый'
      description: 'Для небольшой команды.'
      price: '249 BYN'
      billingCycle: '/мес.'
      billingPeriod: 'при оплате за год'
      badge: 'Популярный'
      button:
        label: 'Купить'
        color: 'air-secondary-accent'
    - id: 'standard'
      title: 'Стандартный'
      description: 'Для растущего отдела продаж.'
      price: '499 BYN'
      billingCycle: '/мес.'
      billingPeriod: 'при оплате за год'
      button:
        label: 'Купить'
      highlight: true
    - id: 'enterprise'
      title: 'Энтерпрайз'
      description: 'Для крупной компании.'
      price: 'По запросу'
      button:
        label: 'Связаться с отделом продаж'
        color: 'air-tertiary'
  class: 'border-b border-(--ui-color-divider-default)'
---
::

### Разделы {#sections}

Пропс `sections` группирует возможности по разделам. Поля раздела:

- `title: string`{lang="ts-type"} — заголовок раздела
- `features: PricingTableSectionFeature[]`{lang="ts-type"} — возможности и их наличие в каждом тарифе:
  - у возможности есть `title` и объект `tiers`: код тарифа → значение
  - `true` / `false` показываются значками «есть» и «нет»
  - строка выводится текстом (например, «Без ограничений», «До 5 сотрудников»)
  - число выводится как есть (например, 10, 100)

::component-code
---
prettier: true
collapse: true
external:
  - tiers
  - sections
externalTypes:
  - PricingTableTier[]
  - PricingTableSection[]
hide:
  - class
ignore:
  - tiers
  - sections
props:
  tiers:
    - id: 'basic'
      title: 'Базовый'
      price: '249 BYN'
      description: 'Для небольшой команды.'
      billingCycle: '/мес.'
      button:
        label: 'Купить'
        color: 'air-secondary-accent'
    - id: 'standard'
      title: 'Стандартный'
      price: '499 BYN'
      description: 'Для растущего отдела продаж.'
      billingCycle: '/мес.'
      button:
        label: 'Купить'
    - id: 'enterprise'
      title: 'Энтерпрайз'
      price: 'По запросу'
      description: 'Для крупной компании.'
      button:
        label: 'Связаться с отделом продаж'
        color: 'air-tertiary'
  sections:
    - title: 'Возможности'
      features:
        - title: 'Сотрудников'
          tiers:
            basic: '5'
            standard: '50'
            enterprise: 'Без ограничений'
        - title: 'CRM'
          tiers:
            basic: true
            standard: true
            enterprise: true
    - title: 'Безопасность'
      features:
        - title: 'Единый вход (SSO)'
          tiers:
            basic: false
            standard: true
            enterprise: true
---
::

## Примеры {#examples}

### Слоты {#with-slots}

Слоты меняют вид любой части таблицы: общие — для всех тарифов, разделов и возможностей, именные — для одного по его коду.

::component-example
---
prettier: true
name: 'pricing-table-slots-example'
collapse: true
---
::

Виды слотов:

| Вид | Шаблон | Что меняет | Пример |
|-----|--------|------------|--------|
| **Тариф** | `#{id-тарифа}-{часть}` | одну часть одного тарифа | `#standard-title`, `#basic-price` |
| **Раздел** | `#section-{id\|заголовок}-title` | заголовок одного раздела | `#section-features-title` |
| **Возможность** | `#feature-{id\|заголовок}-{title\|value}` | одну возможность | `#feature-users-title` |
| **Общие** | `#tier-title`, `#section-title` и другие | все тарифы, разделы или возможности | `#feature-value` |

::warning
Без `id` имя слота строится из заголовка: латинские буквы и цифры остаются, пробелы становятся дефисами («Premium Features!» → `#section-premium-features-title`). Кириллица в имя не попадает, поэтому разделам и возможностям с русскими заголовками задавайте `id`.
::

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

## Тема {#theme}

:component-theme
