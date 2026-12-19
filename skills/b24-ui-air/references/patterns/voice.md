# Черновик и аудиосообщение

диктов голос аудио микрофон распознав voice

[#474](https://github.com/bx-shef/b24-ui/issues/474) [#475](https://github.com/bx-shef/b24-ui/issues/475)

## Композиция

SCREEN Диктовка даёт текст, аудиосообщение даёт отдельное вложение. REPO Есть useSpeechRecognition для браузерной диктовки при поддержке браузером и B24ChatPrompt для ввода. Запись, волна, таймер и предпрослушивание требуют логики приложения. Здесь только имитация. Не включать распознавание, запись или сеть.

## Поведение

Диктовка → предварительный текст → вставка у курсора → правка или откат. Отмена игнорирует поздний результат. Аудио → пауза → продолжение → стоп → проверка → удалить или отправить явно. Пауза не входит в длительность. При отказе доступа оставить обычный ввод. Кнопки с названиями и текст вместо одной волны.

## Приёмка

- Что получается при диктовке? → Текст
- Что выдаёт голосовое? → Вложение
- Есть composable? → useSpeechRecognition
- Где вставлять текст? → У курсора
- Что с поздним результатом? → Игнорировать после отмены
- Как учесть паузу? → Исключить её длительность
- Когда отправлять запись? → Только по подтверждению
- Что после стопа? → Предпрослушивание
- Нет доступа к микрофону? → Ручной ввод
- Что включить в Play? → Только имитацию

## Play

```vue
<script setup lang="ts">
import { ref, onUnmounted } from 'vue'
const draft = ref('')
const before = ref<string>()
const field = ref<HTMLTextAreaElement>()
const state = ref('Готово')
const seconds = ref(0)
let accumulated = 0
let start = 0
function change(next: string) {
  const now = performance.now()
  if (state.value === 'Запись') accumulated += now - start
  if (next === 'Запись') start = now
  if (next === 'Готово' || next === 'Отправлено') accumulated = 0
  seconds.value = Math.floor(accumulated / 1000)
  state.value = next
}
const timer = setInterval(() => {
  if (state.value === 'Запись') seconds.value = Math.floor((accumulated + performance.now() - start) / 1000)
}, 200)
onUnmounted(() => clearInterval(timer))
function insert() {
  before.value = draft.value
  field.value!.setRangeText('Добрый день', field.value!.selectionStart, field.value!.selectionEnd, 'end')
  draft.value = field.value!.value
  field.value!.focus()
}
</script>

<template>
  <div class="p-3 space-y-3">
    <p>Демонстрация без микрофона. Пример текста «Добрый день»</p>
    <textarea ref="field" v-model="draft" aria-label="Черновик" class="border rounded-xl w-full p-2" @input="before = undefined" />
    <div class="flex flex-wrap gap-2">
      <B24Button label="Вставить текст" @click="insert" />
      <B24Button v-if="before !== undefined" label="Отменить вставку" @click="draft = before; before = undefined" />
    </div>
    <p role="status">{{ state }}</p>
    <p>{{ seconds }} с</p>
    <div class="flex flex-wrap gap-2">
      <B24Button v-if="state === 'Запись'" label="Пауза" @click="change('Пауза')" />
      <B24Button v-else-if="state !== 'Проверка'" :label="state === 'Пауза' ? 'Продолжить' : 'Имитировать запись'" @click="change('Запись')" />
      <B24Button v-if="['Запись','Пауза'].includes(state)" label="Стоп" @click="change('Проверка')" />
      <B24Button v-if="state === 'Проверка'" label="Имитировать отправку" @click="change('Отправлено')" />
      <B24Button label="Удалить запись" @click="change('Готово')" />
    </div>
  </div>
</template>
```
