---
title: PromoModal
description: 'Адаптивное окно с персонажем и двумя действиями для знакомства с функцией или сообщения о результате.'
category: overlay
navigation.badge: Soon
keywords:
  - промо
  - шторка
  - персонаж
  - onboarding
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/PromoModal.vue
---

## Использование {#usage}

Поместите кнопку открытия в основной слот или управляйте окном через `v-model:open`. Передайте заголовок в `title`, подзаголовок в `subtitle`, текст в `description`. Подписи кнопок задают `primary-label` и `secondary-label`.

::component-example
---
name: 'promo-modal-example'
---
::

Обе кнопки закрывают окно. Синяя кнопка вызывает событие `primary`, второстепенная — `secondary`. При закрытии крестиком или клавишей Escape эти события не возникают.

На экранах уже 768 пикселей и в мобильном приложении Битрикс24 [Modal](/docs/components/modal) появляется снизу. Персонаж перемещается наверх, кнопки располагаются друг под другом. Градиент использует акцентный цвет текущей темы.

## Примеры {#examples}

### Анимация {#animation}

По умолчанию робот машет рукой при открытии (`wave`). Укажите `animation="float"` для двух плавных подъёмов или `animation="none"` для неподвижного персонажа. Если пользователь ограничил движение в системе, встроенные анимации отключаются.

### Свой персонаж {#custom-character}

Слот `character` заменяет робота. Он скрыт от программ экранного доступа, поэтому смысл сообщения передавайте текстом. В режиме `float` двигается весь слот. Для форматированного текста используйте слот `body` вместо `description`.

```vue
<template>
  <B24PromoModal
    title="Первый проект создан"
    primary-label="Открыть проект"
    secondary-label="Позже"
    animation="float"
  >
    <B24Button label="Показать сообщение" />
    <template #character>
      <img src="/mascot.svg" alt="">
    </template>
    <template #body>
      Пригласите коллег на вкладке <strong>Команда</strong>.
    </template>
  </B24PromoModal>
</template>
```

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

### События {#emits}

:component-emits

## Тема {#theme}

:component-theme
