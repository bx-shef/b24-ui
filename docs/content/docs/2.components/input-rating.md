---
title: InputRating
description: 'Компонент для показа и сбора оценок от пользователей.'
category: form
keywords:
  - star rating
  - stars
  - рейтинг
  - звёзды
  - оценка пользователя
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/InputRating.vue
  - label: Rating
    avatar:
      src: /b24ui/avatar/rekaui.svg
    to: https://reka-ui.com/docs/components/rating
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/input-rating
---

## Использование {#usage}

Директива `v-model` управляет значением оценки InputRating.

::component-code
---
external:
  - modelValue
props:
  modelValue: 3
---
::

Пропс `default-value` задаёт начальное значение, когда управлять состоянием не нужно.

::component-code
---
ignore:
  - defaultValue
props:
  defaultValue: 3
---
::

### Шаг {#step}

Пропс `step` задаёт точность каждой звезды. Значение `0.5` разрешает оценки в ползвезды.

::component-code
---
ignore:
  - defaultValue
props:
  step: 0.5
  defaultValue: 3.5
---
::

### Количество {#length}

Пропс `length` задаёт число звёзд. По умолчанию `5`.

::component-code
---
ignore:
  - defaultValue
props:
  length: 10
  step: 0.5
  defaultValue: 7.5
---
::

### Сбрасываемое значение {#clearable}

Пропс `clearable` позволяет сбросить оценку щелчком по текущему выбранному значению. По умолчанию `false`.

::component-code
---
ignore:
  - defaultValue
props:
  clearable: true
  defaultValue: 3
---
::

### Предпросмотр при наведении {#hoverable}

Пропс `hoverable` определяет, показывает ли оценка предпросмотр значения при наведении на звёзды. По умолчанию `false`.

::component-code
---
ignore:
  - defaultValue
props:
  hoverable: true
  defaultValue: 3
---
::

### Иконка {#icon}

По умолчанию звёзды — залитая иконка `i-bx24-solid-favorite`. Заполненные звёзды окрашены цветом `color`, пустые — той же формы, приглушённым цветом. Половина звезды при `step` `0.5` — та же иконка, обрезанная по ширине.

Пропс `icon` меняет иконку звёзд одного рейтинга, `empty-icon` — только пустых. Контурная звезда — `icon="i-bx24-outline-favorite"`:

```vue
<template>
  <B24InputRating icon="i-bx24-outline-favorite" :default-value="3" />
</template>
```

Для всех рейтингов приложения иконку задаёт `app.config.ts`:

```ts [app.config.ts]
export default defineAppConfig({
  b24ui: {
    inputRating: {
      defaultVariants: {
        icon: 'i-bx24-main-rocket'
      }
    }
  }
})
```

Иконку можно взять любую из [каталога](https://b24-icons.bx-shef.by): имя пишется `i-bx24-<набор>-<имя>`.

Пример ниже — `icon` с другой иконкой:

::component-code
---
ignore:
  - defaultValue
  - icon
props:
  icon: i-bx24-main-rocket
  defaultValue: 4
---
::

### Иконка пустой звезды {#empty-icon}

Пропс `empty-icon` меняет иконку пустых звёзд. Если он не задан, используется та же иконка, что и в `icon`.

::component-code
---
ignore:
  - defaultValue
  - emptyIcon
props:
  emptyIcon: i-bx24-main-rocket
  defaultValue: 3
---
::

### Цвет {#color}

Пропс `color` меняет цвет закрашенных звёзд.

::component-code
---
ignore:
  - defaultValue
props:
  color: 'air-primary-success'
  defaultValue: 4
---
::

### Размер {#size}

Пропс `size` меняет размер звёзд.

::component-code
---
ignore:
  - defaultValue
items:
  size:
    - xs
    - sm
    - md
    - lg
    - xl
props:
  size: xl
  defaultValue: 4
---
::

### Ориентация {#orientation}

Пропс `orientation` меняет ориентацию оценки. По умолчанию `horizontal`.

::component-code
---
ignore:
  - defaultValue
props:
  orientation: vertical
  defaultValue: 4
---
::

### Отключение {#disabled}

Пропс `disabled` отключает InputRating.

::component-code
---
ignore:
  - defaultValue
props:
  disabled: true
  defaultValue: 3
---
::

### Только чтение {#readonly}

Пропс `readonly` показывает оценку без возможности взаимодействия. В отличие от `disabled`, внешний вид остаётся обычным (полная непрозрачность, курсор по умолчанию). Используйте, когда оценку нельзя менять, но выглядеть она должна как обычно.

::component-code
---
ignore:
  - defaultValue
props:
  readonly: true
  defaultValue: 4.5
---
::

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

### События {#emits}

:component-emits

## Тема {#theme}

:component-theme
