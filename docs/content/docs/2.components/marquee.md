---
title: Marquee
description: 'Бегущая строка: бесконечная прокрутка логотипов, отзывов или снимков экрана.'
category: data
keywords:
  - бегущая строка
  - прокрутка
  - лента логотипов
  - ticker
  - scroller
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/Marquee.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/marquee
---

## Использование {#usage}

Содержимое слота по умолчанию бесконечно прокручивается по кругу.

::component-code
---
prettier: true
slots:
  default: |

    <B24Icon name="i-bx24-main-crm" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-tasks" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-chats-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-calendar-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-disk" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-mail" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-telephony-handset-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-robot" class="size-10 shrink-0" />
---
:b24-icon{name="i-bx24-main-crm" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-tasks" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-chats-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-calendar-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-disk" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-mail" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-telephony-handset-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-robot" class="size-10 shrink-0"}
::

::tip
Если пользователь просит меньше движения (`prefers-reduced-motion`), анимация выключается и содержимое стоит на месте.
::

### Пауза при наведении {#pause-on-hover}

Пропс `pause-on-hover` останавливает прокрутку, пока указатель над содержимым.

::component-code
---
prettier: true
props:
  pauseOnHover: true
slots:
  default: |

    <B24Icon name="i-bx24-main-crm" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-tasks" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-chats-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-calendar-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-disk" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-mail" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-telephony-handset-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-robot" class="size-10 shrink-0" />
---
:b24-icon{name="i-bx24-main-crm" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-tasks" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-chats-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-calendar-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-disk" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-mail" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-telephony-handset-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-robot" class="size-10 shrink-0"}
::

### Обратное направление {#reverse}

Пропс `reverse` прокручивает содержимое в обратную сторону.

::component-code
---
prettier: true
props:
  reverse: true
slots:
  default: |

    <B24Icon name="i-bx24-main-crm" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-tasks" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-chats-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-calendar-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-disk" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-mail" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-telephony-handset-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-robot" class="size-10 shrink-0" />
---
:b24-icon{name="i-bx24-main-crm" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-tasks" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-chats-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-calendar-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-disk" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-mail" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-telephony-handset-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-robot" class="size-10 shrink-0"}
::

### Ориентация {#orientation}

Пропс `orientation` задаёт направление прокрутки. По умолчанию `horizontal`.

::component-code
---
prettier: true
class: 'h-96'
props:
  orientation: 'vertical'
slots:
  default: |

    <B24Icon name="i-bx24-main-crm" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-tasks" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-chats-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-calendar-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-disk" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-mail" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-telephony-handset-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-robot" class="size-10 shrink-0" />
---
:b24-icon{name="i-bx24-main-crm" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-tasks" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-chats-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-calendar-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-disk" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-mail" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-telephony-handset-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-robot" class="size-10 shrink-0"}
::

### Повторы {#repeat}

Пропс `repeat` задаёт, сколько раз содержимое повторяется в ленте. По умолчанию `4`.

::component-code
---
prettier: true
props:
  repeat: 6
slots:
  default: |

    <B24Icon name="i-bx24-main-crm" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-tasks" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-chats-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-calendar-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-disk" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-mail" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-telephony-handset-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-robot" class="size-10 shrink-0" />
---
:b24-icon{name="i-bx24-main-crm" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-tasks" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-chats-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-calendar-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-disk" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-mail" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-telephony-handset-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-robot" class="size-10 shrink-0"}
::

### Затенение краёв {#overlay}

Пропс `overlay` в значении `false` убирает градиент по краям ленты. По умолчанию затенение есть.

::component-code
---
prettier: true
props:
  overlay: false
slots:
  default: |

    <B24Icon name="i-bx24-main-crm" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-tasks" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-chats-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-calendar-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-disk" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-mail" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-telephony-handset-1" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-main-robot" class="size-10 shrink-0" />
---
:b24-icon{name="i-bx24-main-crm" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-tasks" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-chats-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-calendar-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-disk" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-mail" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-telephony-handset-1" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-main-robot" class="size-10 shrink-0"}
::

## Примеры {#examples}

### Отзывы {#testimonials}

Две встречные ленты карточек с отзывами.

::component-example{label="С отзывами"}
---
prettier: true
name: 'marquee-testimonials'
collapse: true
overflowHidden: true
class: 'px-0'
---
::

### Снимки экрана {#screenshots}

Наклонные вертикальные ленты снимков экрана.

::component-example{label="Со снимками экрана"}
---
prettier: true
name: 'marquee-screenshots'
collapse: true
overflowHidden: true
class: '!p-0'
---
::

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

## Тема {#theme}

:component-theme
