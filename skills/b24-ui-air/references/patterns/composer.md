# Панель ввода

B24ChatPrompt композер очередь ввода вложени исследован composer

[#473](https://github.com/bx-shef/b24-ui/issues/473) [#476](https://github.com/bx-shef/b24-ui/issues/476)

## Композиция

REPO Один B24ChatPrompt с обычным v-model (modelValue, не v-model:draft), v-model:files, v-model:queue, #footer="{ open }" для выбора файлов, #files, #queue, @submit. B24ChatPromptSubmit принимает status и испускает stop/reload. SCREEN Поиск, роль, подключения и исследование — команды приложения, не свойства поля.

## Поведение

Явно обозначить активный режим. При переключении сохранить текст, файлы, очередь и контекст уже поставленного запроса. Во время streaming новый текст идёт в очередь при v-model:queue. Остановка прерывает ответ, очередь управляется отдельно. На узком экране перенос панели, доступные подписи, Enter не ломает IME.

## Приёмка

- Где draft? → Обычный v-model
- Как хранить файлы? → v-model:files
- Как открыть выбор? → open из footer
- Где очередь? → v-model:queue
- Где слушать submit? → ChatPrompt
- Где слушать stop? → ChatPromptSubmit
- Как повторить после ошибки? → reload
- Менять поле при режиме поиска? → Один экземпляр
- Как сохранить контекст очереди? → Снимок при добавлении
- Кнопки не влезли? → Перенос

## Play

```vue
<script setup lang="ts">
import { ref } from 'vue'
const mode = ref('Поиск')
const text = ref('')
const files = ref<File[]>([])
const queue = ref<{ text: string, files?: File[], mode?: string }[]>([])
const busy = ref(false)
const result = ref('')
function send() {
  result.value = mode.value + ' · ' + text.value + ' · файлов ' + files.value.length
  text.value = ''
  files.value = []
  busy.value = true
}
function next() {
  const item = queue.value.shift()
  if (!item) return
  result.value = item.mode + ' · ' + item.text + ' · файлов ' + (item.files?.length ?? 0)
  busy.value = true
}
function enqueue(items: typeof queue.value) {
  queue.value = items.map(item => item.mode ? item : { ...item, mode: mode.value })
}
</script>

<template>
  <div class="p-3 space-y-3">
    <p role="status" class="wrap-anywhere">{{ result }}</p>
    <B24ChatPrompt v-model="text" v-model:files="files" :queue="queue" :status="busy ? 'streaming' : 'ready'" @update:queue="enqueue" @submit="send" @send="next">
      <template #footer="{ open }">
        <div class="flex flex-wrap gap-2">
          <B24Button type="button" label="Файл" @click="open()" />
          <select v-model="mode" aria-label="Режим">
            <option v-for="item in ['Поиск', 'Роль', 'Подключения', 'Исследование']" :key="item">{{ item }}</option>
          </select>
        </div>
      </template>
      <B24ChatPromptSubmit :status="busy ? 'streaming' : 'ready'" @stop="busy = false" />
    </B24ChatPrompt>
    <B24Button v-if="busy" label="Завершить ответ" @click="busy = false" />
    <B24Button v-else-if="queue.length" label="Отправить следующее" @click="next" />
  </div>
</template>
```
