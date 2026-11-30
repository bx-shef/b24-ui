---
title: Carousel
description: 'Карусель с прокруткой, перетаскиванием и смахиванием на основе Embla.'
category: data
keywords:
  - карусель
  - слайдер
  - галерея
  - слайдшоу
  - swiper
  - image slider
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/Carousel.vue
  - label: Nuxt UI
    iconName: NuxtIcon
    to: https://ui.nuxt.com/docs/components/carousel
  - label: Embla
    to: https://www.embla-carousel.com/docs/v8/api
---

## Использование {#usage}

Компонент Carousel показывает список элементов каруселью.

::component-example
---
collapse: true
overflowHidden: true
name: 'carousel-example'
class: '!p-0'
---
::

::note
На компьютере карусель можно тянуть мышью по горизонтали.
::

### Элементы {#items}

Пропс `items` — массив; каждый элемент выводит слот по умолчанию:

::component-example
---
name: 'carousel-items-example'
class: 'p-8'
---
::

Можно передать и массив объектов с полями:

- `class?: any`{lang="ts-type"}
- `b24ui?: { item?: ClassNameValue }`{lang="ts-type"}

Сколько элементов видно сразу, задают классы [`basis`](https://tailwindcss.com/docs/flex-basis) / [`width`](https://tailwindcss.com/docs/width) у слота `item`:

::component-example
---
name: 'carousel-items-multiple-example'
class: 'p-8 px-16'
---
::

### Ориентация {#orientation}

Пропс `orientation` задаёт направление карусели. По умолчанию `horizontal`.

::note
На компьютере вертикальную карусель можно тянуть мышью сверху вниз.
::

::component-example
---
name: 'carousel-orientation-example'
class: 'p-8'
---
::

::caution
В вертикальной ориентации контейнеру нужна высота.
::

### Стрелки {#arrows}

Пропс `arrows` выводит кнопки «назад» и «вперёд».

::component-example
---
name: 'carousel-arrows-example'
class: 'p-8'
---
::

### Кнопки «назад» и «вперёд» {#prev-next}

Пропсы `prev` и `next` принимают любые пропсы [Button](/docs/components/button/). По умолчанию кнопки `air-secondary-no-accent`.

::component-example
---
name: 'carousel-prev-next-example'
class: 'p-8'
---
::

### Значки кнопок {#prev-next-icons}

Пропсы `prev-icon` и `next-icon` задают значки кнопок. По умолчанию — `arrowLeft` / `arrowRight` из набора иконок интерфейса; при письме справа налево они меняются местами.

::component-example
---
name: 'carousel-prev-next-icon-example'
class: 'p-8'
options:
  - name: 'prevIcon'
    label: 'prevIcon'
    default: 'i-bx24-outline-chevron-left-l'
  - name: 'nextIcon'
    label: 'nextIcon'
    default: 'i-bx24-outline-chevron-right-l'
---
::

### Точки {#dots}

Пропс `dots` выводит точки, по которым можно перейти к нужному слайду.

::component-example
---
name: 'carousel-dots-example'
class: 'p-8 pb-12'
---
::

Число точек зависит от того, сколько слайдов видно сразу:

::component-example
---
name: 'carousel-dots-multiple-example'
class: 'p-8 px-16 pb-12'
---
::

## Плагины {#plugins}

Carousel подключает официальные [плагины Embla Carousel](https://www.embla-carousel.com/docs/v8/plugins). Плагин загружается, только когда включён его пропс.

### Автопрокрутка по слайдам {#autoplay}

Пропс `autoplay` — `true` или объект настроек [плагина Autoplay](https://www.embla-carousel.com/docs/v8/plugins/autoplay) — листает слайды сам.

::component-example
---
name: 'carousel-autoplay-example'
class: 'p-8 px-16 pb-12'
---
::

::note
В примере включён `loop` — карусель бесконечная.
::

### Непрерывная прокрутка {#auto-scroll}

Пропс `auto-scroll` — `true` или объект настроек [плагина Auto Scroll](https://www.embla-carousel.com/docs/v8/plugins/auto-scroll) — прокручивает ленту непрерывно.

::component-example
---
name: 'carousel-auto-scroll-example'
class: 'p-8 px-16 pb-12'
---
::

::note
В примере включён `loop` — карусель бесконечная.
::

### Высота по слайду {#auto-height}

Пропс `auto-height` — `true` или объект настроек [плагина Auto Height](https://www.embla-carousel.com/docs/v8/plugins/auto-height) — подгоняет высоту карусели под самый высокий видимый слайд.

::component-example
---
name: 'carousel-auto-height-example'
class: 'p-8 pt-16'
---
::

::note
Класс `transition-[height]` у контейнера делает смену высоты плавной.
::

### Классы состояния {#class-names}

Пропс `class-names` — `true` или объект настроек [плагина Class Names](https://www.embla-carousel.com/docs/v8/plugins/class-names) — ставит слайдам классы состояния (`is-snapped` и другие).

::component-example
---
name: 'carousel-class-names-example'
class: 'p-8'
---
::

::note
Классы `transition-opacity [&:not(.is-snapped)]:opacity-10` у `item` плавно гасят слайды вне центра.
::

### Смена затуханием {#fade}

Пропс `fade` — `true` или объект настроек [плагина Fade](https://www.embla-carousel.com/docs/v8/plugins/fade) — меняет слайды затуханием вместо прокрутки.

::component-example
---
name: 'carousel-fade-example'
class: 'p-8 pb-12'
---
::

### Колесо мыши {#wheel-gestures}

Пропс `wheel-gestures` — `true` или объект настроек [плагина Wheel Gestures](https://www.embla-carousel.com/docs/v8/plugins/wheel-gestures) — листает карусель колесом мыши или тачпадом.

::note
Прокрутите карусель колесом мыши.
::

::component-example
---
name: 'carousel-wheel-gestures-example'
class: 'p-8 px-16'
---
::

## Примеры {#examples}

### С миниатюрами {#with-thumbnails}

Метод [`scrollTo`](https://www.embla-carousel.com/docs/v8/api/methods#scrollto) у [`emblaApi`](#expose) переходит к слайду по нажатию на миниатюру под каруселью.

::component-example
---
name: 'carousel-thumbnails-example'
class: 'p-8 px-16'
---
::

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

:component-slots

### События {#emits}

:component-emits

### Доступ через ref {#expose}

Типизированный экземпляр компонента доступен через [`useTemplateRef`](https://vuejs.org/api/composition-api-helpers.html#usetemplateref).

```vue
<script setup lang="ts">
const carousel = useTemplateRef('carousel')
</script>

<template>
  <B24Carousel ref="carousel" />
</template>
```

Доступны свойства:

| Имя | Тип |
| ---- | ---- |
| `emblaRef`{lang="ts-type"} | `Ref<HTMLElement \| null>`{lang="ts-type"} |
| `emblaApi`{lang="ts-type"} | [`Ref<EmblaCarouselType \| null>`{lang="ts-type"}](https://www.embla-carousel.com/docs/v8/api/methods#typescript) |

## Тема {#theme}

:component-theme
