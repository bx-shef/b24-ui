---
title: Carousel
description: 'Карусель с прокруткой, перетаскиванием и смахиванием.'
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
  - label: Reka UI
    to: https://reka-ui.com/docs/components/carousel
---

## Использование {#usage}

Carousel показывает список элементов. Прокрутка использует примитивы Reka UI и CSS Scroll Snap.

::component-example
---
collapse: true
overflowHidden: true
name: 'carousel-example'
class: '!p-0'
---
::

::note
На компьютере карусель можно тянуть мышью, на телефоне — смахивать. `:draggable="false"` отключает жесты, стрелки и точки продолжают работать.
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

Пропс `dots` выводит точки перехода и связывает их со слайдами для навигации с клавиатуры.

::component-example
---
name: 'carousel-dots-example'
class: 'p-8 pb-12'
---
::

Число точек равно числу позиций прокрутки. Одна позиция может охватывать несколько слайдов. `slides-to-scroll` задаёт шаг, а `contain-scroll` определяет, как учитываются позиции у краёв:

::component-example
---
name: 'carousel-dots-multiple-example'
class: 'p-8 px-16 pb-12'
---
::

## Управление прокруткой {#scrolling}

`default-value` задаёт начальную позицию, `v-model` управляет текущей. Индексация начинается с нуля. Когда `slides-to-scroll` больше 1, индекс относится к группе слайдов. `update:model-value` сообщает о смене позиции, `settle` — о завершении прокрутки на новой позиции.

### Автопрокрутка по слайдам {#autoplay}

Пропс `autoplay` принимает `true` или объект с `delay` в миллисекундах, `stopOnInteraction` и `stopOnLastSnap`. Автопрокрутка приостанавливается при наведении мыши и останавливается, когда карусель получает фокус с клавиатуры.

::component-example
---
name: 'carousel-autoplay-example'
class: 'p-8 px-16 pb-12'
---
::

::note
В примере включён `loop`, поэтому после последней позиции карусель возвращается к первой. Через `v-model:playing` можно добавить свою кнопку запуска и паузы. Передайте `:default-playing="false"`, чтобы остановить автопрокрутку до первого запуска.
::

### Непрерывная прокрутка {#auto-scroll}

Пропс `auto-scroll` принимает `true` или объект с `speed` в пикселях в секунду, `direction` (`forward` или `backward`) и `stopOnInteraction`. Он прокручивает ленту непрерывно.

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

Пропс `auto-height` подгоняет область просмотра под высоту самого высокого видимого слайда. Работает в горизонтальной ориентации.

::component-example
---
name: 'carousel-auto-height-example'
class: 'p-8 pt-16'
---
::

::note
Класс `transition-[height]` в слоте темы `viewport` делает смену высоты плавной.
::

### Смена затуханием {#fade}

Пропс `fade` накладывает слайды друг на друга и меняет их прозрачность при переходе.

::component-example
---
name: 'carousel-fade-example'
class: 'p-8 pb-12'
---
::

### Колесо мыши {#wheel-gestures}

Пропс `wheel-gestures` включает перелистывание колесом мыши.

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

### С активным слайдом {#with-active-slide}

Активный слайд получает `data-active`, а видимый в области просмотра — `data-in-view`. Те же состояния доступны в слоте по умолчанию как `active` и `inView`. В примере `not-data-active:opacity-10` приглушает остальные слайды.

::component-example
---
name: 'carousel-active-example'
class: 'p-8'
---
::

### С миниатюрами {#with-thumbnails}

Используйте слот `#dot`, чтобы заменить точку миниатюрой и сохранить клавиатурную навигацию. Слот получает индекс позиции `index` и признак текущей позиции `active`. В этом примере каждой позиции соответствует один слайд.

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

Доступны свойства и методы:

| Имя | Тип |
| ---- | ---- |
| `snapCount`{lang="ts-type"} | `number`{lang="ts-type"} |
| `canScrollPrev`{lang="ts-type"} | `boolean`{lang="ts-type"} |
| `canScrollNext`{lang="ts-type"} | `boolean`{lang="ts-type"} |
| `scrollPrev()`{lang="ts-type"} | `() => boolean`{lang="ts-type"} |
| `scrollNext()`{lang="ts-type"} | `() => boolean`{lang="ts-type"} |
| `scrollTo(index)`{lang="ts-type"} | `(index: number) => boolean`{lang="ts-type"} |
| `play()`{lang="ts-type"} | `() => boolean`{lang="ts-type"} |
| `stop()`{lang="ts-type"} | `() => boolean`{lang="ts-type"} |

## Тема {#theme}

:component-theme
