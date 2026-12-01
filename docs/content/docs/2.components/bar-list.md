---
title: BarList
description: 'Горизонтальные полосы для сравнения значений: сотрудники, клиенты, стадии.'
category: data
navigation.badge: New
keywords:
  - bar chart
  - comparison
  - ranking
  - полосы
  - сравнение
  - рейтинг
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/BarList.vue
---

## Использование {#usage}

Пропс `items` — массив строк с подписью и числом. Длина полосы считается от наибольшего значения.

::component-code
---
collapse: true
ignore:
  - items
  - class
external:
  - items
externalTypes:
  - BarListItem[]
props:
  unit: сделок
  items:
    - label: 'Анна Иванова'
      value: 12
    - label: 'Борис Петров'
      value: 8
    - label: 'Вера Сидорова'
      value: 3
  class: 'w-96'
---
::

### Элементы {#items}

Элемент `items` — объект со свойствами:

- `label: string`{lang="ts-type"}
- `value: number`{lang="ts-type"}
- `valueLabel?: string`{lang="ts-type"} — текст вместо числа
- `class?: any`{lang="ts-type"}

### Максимум {#max}

Пропс `max` задаёт значение полной полосы. Без него берётся наибольшее из `items`.

### Цвет {#color}

Пропс `color` меняет цвет полос.

### Размер {#size}

Пропс `size` меняет толщину полосы и размер текста.

## API {#api}

### Свойства {#props}

:component-props

### Слоты {#slots}

:component-slots

## Тема {#theme}

:component-theme
