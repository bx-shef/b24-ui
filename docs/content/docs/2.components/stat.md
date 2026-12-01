---
title: Stat
description: 'Плитка с одним показателем: подпись, значение, пояснение и стрелка динамики.'
category: data
navigation.badge: New
keywords:
  - kpi
  - metric
  - statistic
  - показатель
  - метрика
  - плитка
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/Stat.vue
---

## Использование {#usage}

Stat показывает одно число с подписью. Несколько плиток удобно собирать в сетку.

::component-code
---
props:
  label: Сделок в работе
  value: 12
  class: 'w-56'
---
::

### Пояснение {#hint}

Пропс `hint` добавляет строку под значением, например второе число.

::component-code
---
props:
  label: Выручка
  value: '278 149 BYN'
  hint: '26 сделок'
  class: 'w-56'
---
::

### Динамика {#trend}

Пропс `trend` рисует стрелку рядом со значением: `up` — рост, `down` — снижение.

::component-code
---
props:
  label: Просрочено
  value: 4
  trend: down
  class: 'w-56'
---
::

### Размер {#size}

Пропс `size` меняет отступы и размер текста.

::component-code
---
props:
  size: lg
  label: Выиграно
  value: 38
  class: 'w-64'
---
::

## API {#api}

### Свойства {#props}

:component-props

### Слоты {#slots}

:component-slots

## Тема {#theme}

:component-theme
