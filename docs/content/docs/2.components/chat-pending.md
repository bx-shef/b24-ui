---
title: ChatPending
description: 'Индикатор ожидания первого фрагмента ответа с таймером и кнопкой остановки.'
navigation.badge: Soon
category: chat
keywords: [ожидание ответа, таймер, остановка генерации]
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/ChatPending.vue
---

## Использование {#usage}

Пока запрос отправлен, покажите `ChatPending`. При появлении шагов или первого фрагмента замените его на [ChatTurn](/docs/components/chat-turn/). Передайте обоим компонентам одно время начала, чтобы счётчик продолжал идти.

В `label` укажите текущую операцию. Подпись использует [ChatShimmer](/docs/components/chat-shimmer/) и объявляется отдельно от счётчика, чтобы экранный диктор не читал время каждую секунду.

::component-example
---
name: 'chat-pending-example'
collapse: true
---
::

## Время и остановка {#timing}

`metadata.startedAt` — время начала запроса в миллисекундах Unix. Для истории сохраните `metadata.duration` в секундах. Это значение имеет приоритет над таймером. Формат — минуты и секунды. Без метаданных время скрыто.

Для логотипа или аватара используйте слот `#leading`. Свойство `stoppable` показывает кнопку остановки во время работы. Событие `stop` передайте обработчику приложения. При использовании AI SDK вызовите `stop()` из `useChat`, сохраните длительность и установите состояние `stopped`. Компонент не открывает сетевое соединение.

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

### События {#emits}

:component-emits

## Тема {#theme}

:component-theme
