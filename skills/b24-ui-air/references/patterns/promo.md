# Промо и иллюстрация

промо B24PromoModal модал васил офиса иллюстрац promo

[#435](https://github.com/bx-shef/b24-ui/issues/435) [#462](https://github.com/bx-shef/b24-ui/issues/462)

## Композиция

REPO B24PromoModal показывает василёк один раз за открытие, 3,6 с с учётом prefers-reduced-motion. OWNER Видео исключено. SCREEN Офис с полупрозрачной рамкой, арт в #character, преимущества в #body, градиентная B24Button color="air-boost". Не угадывать анимацию и точные цвета. actions с onClick или #actions="{ close }", нет primary-label и @primary.

## Поведение

Сразу показать текст и доступные действия, не ждать анимацию. Декор скрыт от чтения. Действие → локальный результат → close(). Уместить длинный текст на телефоне. Escape и фокус обратно. Было на 390 px — плавающий переключатель «Код» закрывал последнюю строку. Держать управление Play вне области результата. Проверить длинный текст, доступность действия после прокрутки и возврат фокуса.

Слот #character инертный. Оставьте ссылки в #body. Если версия поддерживает character=false, этот параметр убирает область декора. Для статичного штатного знака используйте animation=false. Проверьте наличие параметров по метаданным.

## Приёмка

- Как повторять василёк бесконечно? → Один цикл
- Длительность штатного движения? → 3,6 с
- Ограничено движение? → Статика
- Когда включить действие? → Сразу
- Куда добавить офис? → Слот character
- Где преимущества? → Слот body
- Подойдёт @primary? → onClick в actions
- Как закрыть из actions? → Вызвать close
- Градиентная CTA? → air-boost
- Вставить видео? → Исключить

## Play

```vue
<script setup lang="ts">
import { ref } from 'vue'
const active = ref('')
</script>

<template>
  <div class="flex flex-wrap gap-3 p-3">
    <B24PromoModal v-for="title in ['Новые возможности', 'Офисы']" :key="title" :title="title" description="Организуйте рабочий день команды">
      <B24Button :label="title" />
      <template v-if="title === 'Офисы'" #character>
        <svg viewBox="0 0 100 100" aria-hidden="true" class="w-24 rounded-xl border border-current">
          <path d="M20 85V12H65V45H82V85Z M30 30H52 M30 45H52 M30 60H52" fill="none" stroke="currentColor" stroke-width="5" />
        </svg>
      </template>
      <template #body>
        <ul><li>Свободные места</li><li>План встреч</li></ul>
      </template>
      <template #actions="{ close }">
        <B24Button color="air-boost" label="Выбрать" @click="active = title; close()" />
      </template>
    </B24PromoModal>
    <p role="status">{{ active }}</p>
  </div>
</template>
```
