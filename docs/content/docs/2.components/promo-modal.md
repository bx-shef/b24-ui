---
title: PromoModal
description: 'Адаптивное окно с анимированным знаком и двумя действиями для знакомства с функцией или сообщения о результате.'
category: overlay
navigation.badge: Soon
keywords:
  - промо
  - шторка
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
---

## Использование {#usage}

Проверьте, что ваша версия `@bxshefby/b24ui-nuxt` содержит `B24PromoModal`. Метка `Soon` означает, что пример на сайте опережает выпуск в npm.

Поместите кнопку открытия в основной слот или управляйте окном через `v-model:open`. Передайте заголовок в `title`, подзаголовок в `subtitle`, текст в `description`. Подписи кнопок задают `primary-label` и `secondary-label`.

::component-example
---
name: 'promo-modal-example'
---
::

Обе стандартные кнопки закрывают окно. Синяя кнопка вызывает событие `primary`, второстепенная — `secondary`. При закрытии крестиком или клавишей Escape эти события не возникают.

На компьютере открывается [Modal](/docs/components/modal). На экранах уже 768 пикселей и в мобильном приложении Битрикс24 появляется нижняя шторка [Drawer](/docs/components/drawer). Потяните её вниз за ручку, чтобы закрыть. Чтобы запретить смахивание, укажите `:dismissible="false"`. Знак перемещается наверх, кнопки располагаются друг под другом. Градиент использует акцентный цвет текущей темы.

## Примеры {#examples}

Перед использованием примеров проверьте, что установленная версия `@bxshefby/b24ui-nuxt` содержит `B24PromoModal`.

### Свои кнопки или весь блок {#custom-content}

Слот `actions` заменяет обе кнопки. Заголовок, подзаголовок и текст сохраняются. Передавать `primary-label` и `secondary-label` в этом случае не нужно.

Слот `content` заменяет весь блок слева от знака, а в шторке — под ним. Внутри можно расположить заголовок, подзаголовок, текст и кнопки в любом порядке. Этот слот получает `title`, `subtitle`, `description` и заменяет в том числе слоты `body` и `actions`. Оставьте проп `title`, чтобы у окна было доступное имя.

В обоих слотах обработчики кнопок задаёте вы. Вызовите `close()`, когда окно нужно закрыть, например после успешного сохранения.

::component-example
---
name: 'promo-modal-slots-example'
---
::

### Василёк {#cornflower}

При открытии окна лепестки василька раскрываются по очереди. По ним проходит световая волна, пока цветок делает оборот. Через 3,6 секунды он плавно останавливается. Если пользователь ограничил движение в системе, знак остаётся неподвижным.

::component-example
---
name: 'promo-modal-cornflower-example'
---
::

### Своя анимация в слоте character {#animated-character}

В `PromoModalCharacterExample` слот `#character` заменяет василёк анимированной галочкой. При ограничении движения сразу виден результат.

::component-example
---
name: 'promo-modal-character-example'
---
::

### Промпт для своей иллюстрации {#brand-prompt}

Заполните «Объект» и «Сценарий анимации». Можно приложить изображение. Промпт задаёт 3,6 секунды, как у василька. Слот `#character` длительность не ограничивает.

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

Создай один файл BrandMark.vue для слота #character компонента B24PromoModal. Нарисуй описанный объект на прозрачном фоне. Если приложен образец, сохрани его пропорции и цвета.

Технология. Vue 3, встроенный SVG и CSS @keyframes в `<style scoped>`. Без зависимостей, внешних ресурсов, таймеров и обращения к DOM. Для идентификаторов градиентов и масок используй useId() из Vue, чтобы несколько экземпляров работали вместе при SSR.

Размеры. Корневой SVG занимает 100% ширины, display: block, height: auto, aspect-ratio: 10 / 9. Используй viewBox="0 0 240 216" и preserveAspectRatio="xMidYMid meet". Ширину задаёт родитель. Проверь окно при 256 × 230,4 px и шторку при 160 × 144 px. На всех кадрах оставь поля не менее 4% от краёв, без обрезки, растяжения и сдвига соседнего текста.

Движение. Проиграй заданный сценарий один раз при появлении компонента. Уложи все действия и задержки в 3,6 секунды. Оставь финальный кадр без зацикливания.

Доступность. Иллюстрация декоративная, aria-hidden="true", без текста, ссылок и кнопок. По умолчанию показывай финальный кадр. Включай движение только при prefers-reduced-motion: no-preference. Проверь видимость в светлой и тёмной темах.

Верни полный код BrandMark.vue и короткий пример подключения через `<template #character>` в B24PromoModal.
::

### Как заменить василёк {#custom-character}

Сохраните `BrandMark.vue` рядом с файлом примера. PromoModal задаёт ширину и положение знака.

```vue
<script setup lang="ts">
import BrandMark from './BrandMark.vue'
</script>

<template>
  <B24PromoModal title="Проект создан" primary-label="Понятно">
    <B24Button label="Показать" />
    <template #character>
      <BrandMark />
    </template>
  </B24PromoModal>
</template>
```

Для статичного SVG из `public/` подставьте `<img src="/brand-mark.svg" class="block h-auto w-full" alt="">`. Скринридеры пропускают знак. Важный текст передавайте через `description` или `body`.

## API

### Пропсы {#props}

:component-props

### Слоты {#slots}

Основной слот получает `{ open: boolean }`. Слот `actions` получает `{ close: () => void }`, а `content` — `{ close: () => void, title: string, subtitle?: string, description?: string }`. Слоты `body` и `character` не принимают параметров.

:component-slots

### События {#emits}

:component-emits

## Тема {#theme}

:component-theme
