---
title: Marquee
description: 'Бесконечная бегущая строка из любого содержимого.'
category: element
keywords:
  - бегущая строка
  - прокрутка
  - карусель логотипов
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

    <B24Icon name="i-bx24-common-service-bitrix24" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-google" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-microsoft" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-apple" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-dropbox" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-yandex" class="size-10 shrink-0" />
---
:b24-icon{name="i-bx24-common-service-bitrix24" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-google" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-microsoft" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-apple" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-dropbox" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-yandex" class="size-10 shrink-0"}
::

::tip
Если в системе включено «Уменьшить движение», прокрутки нет — содержимое стоит на месте.
::

### Пауза при наведении {#pause-on-hover}

Пропс `pause-on-hover` останавливает прокрутку, пока на строку наведён указатель.

::component-code
---
prettier: true
props:
  pauseOnHover: true
slots:
  default: |

    <B24Icon name="i-bx24-common-service-bitrix24" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-google" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-microsoft" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-apple" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-dropbox" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-yandex" class="size-10 shrink-0" />
---
:b24-icon{name="i-bx24-common-service-bitrix24" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-google" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-microsoft" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-apple" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-dropbox" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-yandex" class="size-10 shrink-0"}
::

### Обратное направление {#reverse}

Пропс `reverse` меняет направление прокрутки.

::component-code
---
prettier: true
props:
  reverse: true
slots:
  default: |

    <B24Icon name="i-bx24-common-service-bitrix24" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-google" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-microsoft" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-apple" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-dropbox" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-yandex" class="size-10 shrink-0" />
---
:b24-icon{name="i-bx24-common-service-bitrix24" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-google" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-microsoft" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-apple" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-dropbox" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-yandex" class="size-10 shrink-0"}
::

### Ориентация {#orientation}

Пропс `orientation` прокручивает содержимое по вертикали.

::component-code
---
prettier: true
class: 'h-96'
props:
  orientation: 'vertical'
slots:
  default: |

    <B24Icon name="i-bx24-common-service-bitrix24" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-google" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-microsoft" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-apple" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-dropbox" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-yandex" class="size-10 shrink-0" />
---
:b24-icon{name="i-bx24-common-service-bitrix24" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-google" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-microsoft" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-apple" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-dropbox" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-yandex" class="size-10 shrink-0"}
::

### Повторы {#repeat}

Пропс `repeat` задаёт, сколько раз содержимое повторяется в строке. По умолчанию — 4.

::component-code
---
prettier: true
props:
  repeat: 6
slots:
  default: |

    <B24Icon name="i-bx24-common-service-bitrix24" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-google" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-microsoft" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-apple" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-dropbox" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-yandex" class="size-10 shrink-0" />
---
:b24-icon{name="i-bx24-common-service-bitrix24" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-google" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-microsoft" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-apple" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-dropbox" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-yandex" class="size-10 shrink-0"}
::

### Затемнение краёв {#overlay}

Пропс `overlay` убирает плавное затухание по краям строки.

::component-code
---
prettier: true
props:
  overlay: false
slots:
  default: |

    <B24Icon name="i-bx24-common-service-bitrix24" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-google" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-microsoft" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-apple" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-dropbox" class="size-10 shrink-0" />
    <B24Icon name="i-bx24-common-service-yandex" class="size-10 shrink-0" />
---
:b24-icon{name="i-bx24-common-service-bitrix24" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-google" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-microsoft" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-apple" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-dropbox" class="size-10 shrink-0"}
:b24-icon{name="i-bx24-common-service-yandex" class="size-10 shrink-0"}
::

## Примеры {#examples}

### Отзывы {#testimonials}

Бегущая строка из карточек отзывов.

::component-example
---
prettier: true
name: 'marquee-testimonials'
collapse: true
overflowHidden: true
class: 'px-0'
---
::

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

## Тема {#theme}

:component-theme
