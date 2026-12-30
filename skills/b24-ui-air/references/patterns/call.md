# Аналитика звонка

звонк расшифров таймкод плеер транскрип call

[#456](https://github.com/bx-shef/b24-ui/issues/456)

## Композиция

LIVE Единая прокрутка, закреплённые якоря (не вкладки), оценка, резюме, сворачиваемая расшифровка. B24Card, B24Button, нативные details. Постоянный плеер снизу (замер 61 px, не фиксированный токен). Различать оценку 0 и отсутствие оценки null. Таймкоды, скорость и синхронизация — логика приложения.

## Поведение

Клик по времени меняет позицию, активная реплика определяется временем. Ручной скролл отключает слежение, кнопка возвращает его. Пауза, перемотка и смена скорости сохраняют позицию. Не переводить фокус на каждую строку. Узкий экран сохраняет последний текст над плеером. Пример имитирует время без аудиосервиса.

## Приёмка

- Заменить якоря вкладками? → Один документ
- Оценка ноль? → Показать 0
- Оценка null? → Нет оценки
- Как перейти к реплике? → Перемотка по времени
- Как определить активную строку? → По текущему времени
- Пользователь прокрутил вверх? → Приостановить слежение
- Как вернуть слежение? → Явная кнопка
- Что при смене скорости? → Сохранить позицию
- Куда уходит фокус при воспроизведении? → Не перемещать
- Как показать последнюю строку? → До и после прокрутки плеер не перекрывает последнюю строку и нижний край действия, действие срабатывает

## Play

```vue
<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
const score = ref<number | null>(0)
const lines = Array.from({ length: 12 }, (_, i) => i % 2 ? 'Ответ консультанта' : 'Вопрос клиента')
const playing = ref(false)
const speed = ref(1)
const time = ref(0)
const follow = ref(false)
const active = computed(() => Math.min(lines.length - 1, Math.floor(time.value / 5)))
const body = ref<HTMLElement>()
const transcript = ref<HTMLDetailsElement>()
let position = 0
function onScroll() {
  if (body.value?.scrollTop !== position) follow.value = false
}
function scroll() {
  if (follow.value && transcript.value?.open) body.value?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  position = body.value?.scrollTop ?? 0
}
watch(active, scroll, { flush: 'post' })
const timer = setInterval(() => {
  if (!playing.value) return
  time.value = Math.min(60, time.value + speed.value)
  if (time.value === 60) playing.value = false
}, 1000)
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <section class="flex flex-col max-h-[90dvh] gap-2 p-2">
    <nav class="flex flex-wrap gap-2">
      <B24Button label="Резюме" @click="follow = false; body && body.scrollTo(0, 0)" />
      <B24Button label="Реплики" @click="transcript.open = true; transcript.scrollIntoView({ block: 'nearest' })" />
    </nav>
    <div ref="body" class="overflow-auto space-y-3" tabindex="0" @scroll="onScroll" @wheel="follow = false" @touchmove="follow = false" @keydown="follow = false">
      <B24Card>Оценка {{ score == null ? 'не выставлена' : score }}. Клиент уточнил сроки поставки.</B24Card>
      <details ref="transcript" open>
        <summary>Расшифровка</summary>
        <p v-for="(line, i) in lines" :key="i" :aria-current="active === i" class="py-2 aria-[current=true]:font-bold">
          <B24Button :label="i * 5 + ' с'" @click="time = i * 5" /> {{ line }}
        </p>
      </details>
    </div>
    <footer class="flex flex-wrap gap-2 items-center">
      <B24Button :label="playing ? 'Пауза' : 'Пуск'" @click="if (time === 60) time = 0; playing = !playing" />
      <select v-model="speed" aria-label="Скорость"><option :value="1">1×</option><option :value="2">2×</option></select>
      <input v-model.number="time" aria-label="Позиция" type="range" min="0" max="60">
      {{ time }} с
      <B24Button label="Следить" :aria-pressed="follow" @click="follow = !follow; scroll()" />
    </footer>
  </section>
</template>
```
