---
title: BarList
description: 'Горизонтальные полосы для сравнения значений: сотрудники, клиенты, стадии.'
category: data
navigation.badge: New
keywords:
  - bar chart
  - comparison
  - ranking
  - funnel
  - воронка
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
- `color?: string`{lang="ts-type"} — цвет этой полосы: `air-*`, любой CSS-цвет или градиент :badge{label="2.21+" class="align-text-top"}
- `class?: any`{lang="ts-type"}

### Максимум {#max}

Пропс `max` задаёт значение полной полосы. Без него берётся наибольшее из `items`.

### Цвет {#color}

Пропс `color` меняет цвет полос.

### Свой цвет полосы :badge{label="2.21+" class="align-text-top"} {#bar-color}

Полоса берёт цвет из двух CSS-переменных, а если они не заданы — из пропса `color`:

- `--b24ui-bar-list-color` — цвет;
- `--b24ui-bar-list-image` — градиент, ложится поверх цвета.

Переменные задают на самом списке, на его родителе или в `main.css`, со своей веткой для тёмной темы. `!important` не нужен:

```vue
<template>
  <B24BarList :items="items" class="[--b24ui-bar-list-image:linear-gradient(90deg,#4f7be8,#1e9e9a)]" />
</template>
```

```css [app/assets/css/main.css]
.chat-bars {
  --b24ui-bar-list-image: linear-gradient(90deg, #4f7be8, #1e9e9a);
}

.dark .chat-bars {
  --b24ui-bar-list-image: linear-gradient(90deg, #8fb0ff, #5fd6d1);
}
```

Цвет одной полосы задаёт `color` у элемента `items`: имя `air-*` (`air-primary`, `air-primary-success`, `air-primary-alert`, `air-primary-copilot`, `air-primary-warning`), CSS-цвет или градиент. Он главнее переменных списка и пропса `color`.

```ts
const items = [
  { label: 'Выиграно', value: 12, color: 'air-primary-success' },
  { label: 'В работе', value: 8, color: '#e88a00' },
  { label: 'Новые', value: 3, color: 'linear-gradient(90deg, #4f7be8, #1e9e9a)' }
]
```

::note
Значение с `url()`, `image()` или `image-set()` полоса не берёт: данные элементов могут прийти извне, а такое значение загружает файл с чужого адреса.
::

::tip
Класс `bg-*` в `b24ui.bar` по-прежнему заменяет переменные: `:b24ui="{ bar: 'bg-[linear-gradient(90deg,#4f7be8,#1e9e9a)]' }"` работает без `!`.
::

### Размер {#size}

Пропс `size` меняет толщину полосы и размер текста.

## Примеры {#examples}

### Воронка этапов {#funnel}

Расположите этапы в порядке прохождения и передайте в `max` число участников на первом этапе. В этой воронке каждый следующий этап проходит подмножество участников предыдущего. Длина полосы показывает долю от начала. В слоте `#label` рядом с полным названием этапа приведены обе доли, от предыдущего этапа и от начала.

Например, профиль заполнили 90 из 180 зарегистрировавшихся. Это 50 % от предыдущего этапа и 37,5 % от 240 посетителей. Числа доступны текстом, даже если полосы не видны. Ноль при ненулевой базе означает 0 %. При нулевой базе доля не определена, поэтому пример выводит прочерк и задаёт шкале положительный максимум.

::component-example
---
name: 'funnel-example'
collapse: true
---
::

Для временных рядов и сравнения нескольких серий используйте [Chart](/docs/components/chart/). Для такой воронки достаточно `BarList`. Расчёт переходов и выбор этапов остаются в приложении.

## API {#api}

### Свойства {#props}

:component-props

### Слоты {#slots}

:component-slots

## Тема {#theme}

:component-theme
