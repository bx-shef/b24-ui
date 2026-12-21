# Аватар и акценты AI

аватар кольцо инициалы подсказки градиент B24Avatar accents

[#470](https://github.com/bx-shef/b24-ui/issues/470) [#471](https://github.com/bx-shef/b24-ui/issues/471)

## Композиция

SCREEN Кольцо вокруг B24Avatar и внутренний штрих — два слоя CSS, свойства gradient нет. text или alt для инициалов. Проверить 24/32/44/48/96 px. Градиент имени и иконки AI проверять на выбранном фоне, при нехватке контраста оставить сплошной текст. B24Button для подсказок.

## Поведение

Выбор отмечать текстом и aria-pressed. Длинные подсказки переносить, при нуле скрывать контейнер. Вставлять в черновик, сохранять прежний текст. Отправлять только отдельным действием. В forced-colors оставить читаемый текст и границы.

## Приёмка

- У Avatar есть gradient? → Обёртка CSS
- Какие слои вокруг фото? → Кольцо и внутренний контур
- Что при ошибке фото? → Инициалы
- Как тестировать размеры? → От 24 до 96
- Как отличить выбор без цвета? → Текст и aria-pressed
- Что с контрастом выделенного? → Проверить на фоне выбора
- Нет подсказок? → Скрыть ряд
- Три длинных подсказки? → Перенос строк
- Клик сразу отправляет? → Только вставка
- Что с прежним текстом? → Сохранить черновик

## Play

```vue
<script setup lang="ts">
import { ref } from 'vue'
const active = ref(false)
const text = ref('')
const sent = ref('')
const hints = ['Сократи', 'Предложи три варианта окончания письма для клиента', 'Переведи']
</script>

<template>
  <div class="p-3 space-y-3">
    <button type="button" :aria-pressed="active" class="flex items-center gap-2 rounded-xl p-2 aria-pressed:bg-(--ui-color-design-tinted-bg)" @click="active = !active">
      <span class="rounded-full bg-linear-to-r from-(--ui-color-accent-brand-blue) to-(--ui-color-design-filled-copilot-bg) p-0.5">
        <B24Avatar alt="Анна Иванова" class="ring-1 ring-current" />
      </span>
      AI · Анна {{ active ? '✓' : '' }}
    </button>
    <div v-if="hints.length" class="flex flex-wrap gap-2">
      <B24Button v-for="hint in hints" :key="hint" color="air-secondary-no-accent" class="max-w-full h-auto" @click="text += (text ? ' ' : '') + hint">
        <span class="whitespace-normal">{{ hint }}</span>
      </B24Button>
    </div>
    <B24Textarea v-model="text" aria-label="Черновик" class="w-full" />
    <B24Button :disabled="!text.trim()" label="Отправить" @click="sent = text; text = ''" />
    <p role="status" class="wrap-anywhere">{{ sent }}</p>
  </div>
</template>
```
