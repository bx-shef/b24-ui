---
title: PromoModal
description: 'Промоокно с иллюстрацией и кнопками. Знакомит с новой функцией, приветствует пользователя или показывает результат действия.'
category: overlay
navigation.badge: Soon
keywords:
  - промо
  - шторка
  - размытие фона
  - overlayBlur
  - василёк
  - логотип
  - onboarding
  - промоокно
  - анимированная иллюстрация
  - генерация анимации
  - своя анимация
  - animation prompt
  - персонаж
  - feature announcement
links:
  - label: GitHub
    iconName: GitHubIcon
    to: https://github.com/bx-shef/b24-ui/blob/main/src/runtime/components/PromoModal.vue
  - label: Modal
    iconName: Bitrix24Icon
    to: /docs/components/modal/
  - label: Drawer
    iconName: Bitrix24Icon
    to: /docs/components/drawer/
  - label: Button
    iconName: Bitrix24Icon
    to: /docs/components/button/
---

## Использование {#usage}

Передайте заголовок в `title`, а текст под ним в `description`. Короткую строку между ними можно добавить через `subtitle`. Кнопку, которая открывает окно, поместите в основной слот. Если открытие зависит от состояния приложения, используйте `v-model:open`.

Передайте кнопки внутри окна в `actions`. Для каждой можно указать подпись, цвет и обработчик нажатия. [Свойства Button](/docs/components/button/)

::component-example
---
name: 'promo-modal-example'
---
::

При ширине от 768 CSS-пикселей окно открывается по центру. На более узком экране и в мобильном приложении Битрикс24 оно открывается снизу. В шторке иллюстрация находится над текстом, а кнопки идут друг под другом.

Чтобы отключить размытие в обоих режимах, задайте `overlay-blur="off"`. Значение `auto` учитывает системное ограничение движения, `on` включает размытие всегда.

В объектах `modal` и `drawer` можно переопределить `overlayBlur` и `dismissible` для каждого режима. Оба объекта также принимают `overlay`, `scrollbarThin` и `closeIcon`. Только для окна доступны `transition` и `scrollable`, для шторки — `handle`, `handleOnly` и `closeThreshold`.

При изменении ширины вёрстка подстраивается сразу. Смена компонента и его настроек при переходе через 768 пикселей, как и изменение `modal.scrollable`, применяются при следующем открытии.

### Настройки модального окна {#modal-options}

На широком экране сравните [размытие фона Modal](/docs/components/modal/#overlay-blur) с включённым и выключенным переключателем. Параметр `transition: false` отключает переход окна и не влияет на анимацию иллюстрации.

::component-example
---
name: 'promo-modal-overlay-example'
---
::

### Настройки шторки {#drawer-options}

В этом примере [Drawer](/docs/components/drawer/#handle-only) открывается в мобильном режиме. При `handleOnly: true` тяните шторку вниз за ручку. Выключите переключатель, откройте её снова и потяните за заголовок. Класс `touch-none` на заголовке отдаёт жест шторке. Текст ниже можно прокручивать.

::component-example
---
name: 'promo-modal-drawer-example'
iframe:
  title: 'Настройки шторки PromoModal'
  height: 420
  class: 'max-w-[390px]'
iframeMobile: true
---
::

Если пользователь должен сначала прочитать условия и подтвердить действие, используйте [Modal с иллюстрацией](/docs/components/modal#illustrated).

## Примеры {#examples}

### Действия по кнопкам {#actions}

Задайте `onClick` у кнопки, чтобы выполнить действие перед закрытием окна. Если кнопки меняются местами, укажите каждой постоянный `key`.

::component-example
---
name: 'promo-modal-actions-example'
---
::

### Как оставить окно открытым {#prevent-close}

Если кнопка всегда оставляет окно открытым, задайте ей `closeOnClick: false`. Если это зависит от проверки, вызовите `event.preventDefault()` в `onClick` до первого `await`. В примере «Проверить» обновляет текст, а «Отправить» закрывает окно после проверки.

При `:dismissible="false"` закрыть окно можно кнопкой или крестиком. Нажатие Escape и клик вне окна вызывают `@close:prevent`, а жест закрытия шторки отключается.

::component-example
---
name: 'promo-modal-prevent-close-example'
---
::

### Свои кнопки {#with-actions-slot}

Используйте `#actions`, если нужны собственная разметка или кнопки. Слот передаёт функцию `close()`. Вызовите её, когда действие завершится, например после сохранения.

::component-example
---
name: 'promo-modal-actions-slot-example'
---
::

### Свой блок с текстом и кнопками {#custom-content}

Через `#content` можно заменить заголовок, текст и кнопки одной разметкой. Свойство `title` задаёт доступное имя окна и для этого варианта.

::component-example
---
name: 'promo-modal-content-slot-example'
---
::

### Иллюстрация по умолчанию {#cornflower}

При открытии окна лепестки василька раскрываются по очереди, затем цветок поворачивается. Анимация длится 3,6 секунды и проигрывается один раз. При системном ограничении движения сразу виден финальный кадр.

::component-example
---
name: 'promo-modal-cornflower-example'
---
::

### Своя анимация {#animated-character}

В этом примере слот `#character` заменяет василёк галочкой. Откройте окно, чтобы увидеть анимацию, или скопируйте запрос на вкладке «Промпт».

::tabs{class="gap-0"}

::component-example{label="Результат"}
---
name: 'promo-modal-character-example'
collapse: true
---
::

::div{label="Промпт"}

```text [Галочка в зелёном круге]
Создай иллюстрацию для слота #character в B24PromoModal. Верни код Vue 3 со встроенным SVG и CSS в <style scoped>, без зависимостей.

Объект — белая галочка на зелёном круге. В SVG с viewBox="0 0 240 216" помести в точку (120, 108) круг радиусом 72 цвета #098c79. За ним нарисуй ореол радиусом 92 цвета #12b99a с непрозрачностью 14%. Для галочки используй путь M82 108l26 26 51-54, pathLength="1", обводку толщиной 14 без заливки и скруглённые концы и углы.

Сценарий — один раз за 3,6 секунды с ease-in-out. Круг растёт из центра с 50% до 110% к 22% времени, к 35% возвращается к 100%. С 25% до 62% прорисуй галочку слева направо. С 68% до 80% увеличь круг до 108%, к концу верни к 100%. Ореол неподвижен.

Сохрани прозрачный фон и пропорции при ширине 160 и 256 пикселей. Задай aria-hidden="true". Включай движение только при prefers-reduced-motion: no-preference. В остальных случаях сразу покажи финальный кадр.
```

::

::

### Промпт для своей иллюстрации {#brand-prompt}

Опишите, что нарисовать и как это должно двигаться. Если у вас есть эскиз или логотип, приложите его к запросу.

::prompt
---
description: Создать анимированную иллюстрацию для слота character.
actions:
  - copy
  - cursor
  - windsurf
class: 'w-full my-0'
---
Объект — `[опишите персонажа, предмет или логотип, его внешний вид и цвета]`.

Сценарий анимации — `[опишите начальное положение, последовательность действий и финальный кадр]`.

Создай `BrandMark.vue` для слота `#character` компонента `B24PromoModal`. Используй прозрачный фон. Если приложен образец, сохрани его цвета и пропорции.

- Используй Vue 3, встроенный SVG и `@keyframes` в `<style scoped>`. Обойдись без внешних ресурсов, зависимостей, таймеров и доступа к DOM. Для идентификаторов градиентов и масок используй `useId()` из Vue.
- Задай `viewBox="0 0 240 216"` и `preserveAspectRatio="xMidYMid meet"`. SVG должен занимать всю заданную родителем ширину и сохранять пропорцию 10:9. Оставь поля не меньше 4% на всех кадрах. Проверь результат при ширине 160 и 256 пикселей и в обеих темах.
- Проиграй движение один раз за 3,6 секунды и оставь финальный кадр. Используй `aria-hidden="true"` для декоративного SVG. Показывай движение только при `prefers-reduced-motion: no-preference`, иначе сразу выводи финальный кадр.

Верни полный код `BrandMark.vue` и короткий пример подключения через `<template #character>`.
::

### Как заменить василёк {#custom-character}

Импортируйте `BrandMark.vue` и передайте его в `#character`. Ширину и положение иллюстрации задаёт окно.

```vue
<script setup lang="ts">
import BrandMark from './BrandMark.vue'
</script>

<template>
  <B24PromoModal title="Проект создан" :actions="[{ label: 'Понятно', color: 'air-primary' }]">
    <B24Button label="Показать" />
    <template #character>
      <BrandMark />
    </template>
  </B24PromoModal>
</template>
```

Статичный файл из `public/` можно показать через `<img src="/brand-mark.svg" class="block h-auto w-full" alt="">`. Текст, который нужно прочитать, помещайте в `description` или `#body`.

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

Основной слот получает текущее состояние `open`. Слоты `#actions` и `#content` получают `close()`, а `#content` также получает `title`, `subtitle` и `description`. Слоты `#body` и `#character` используются без параметров.

:component-slots

### События {#emits}

:component-emits

## Тема {#theme}

:component-theme
