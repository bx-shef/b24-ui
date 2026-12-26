<script setup lang="ts">
import { ref, watch } from 'vue'
import { maxDocumentBytes, readDocument } from '../projectDocument'

const props = defineProps<{ files: Record<string, string>, serialize: () => string | undefined }>()
const open = ref(false)
const error = ref('')
const preview = ref<Record<string, string>>()
const loading = ref(false)
let revision = 0

function reset() {
  revision++
  preview.value = undefined
  error.value = ''
  loading.value = false
}
watch(open, reset, { flush: 'sync' })

function download() {
  reset()
  try {
    const content = props.serialize()
    if (!content) {
      error.value = 'Откройте код и сохраните изменения перед скачиванием.'
      return
    }
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([content], { type: 'application/json' }))
    link.download = 'play-project.json'
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    link.click()
  } catch {
    error.value = 'Не удалось сохранить проект. Проверьте размер, имена файлов, синтаксис и импорты.'
  }
}

async function inspect(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  reset()
  if (file.size > maxDocumentBytes) {
    error.value = 'Размер файла превышает 32 000 байт.'
    return
  }
  const current = revision
  loading.value = true
  try {
    const bytes = new Uint8Array(await file.arrayBuffer())
    if (current === revision) preview.value = readDocument(bytes)
  } catch {
    if (current === revision) error.value = 'Проверьте формат play-project.json и имена файлов.'
  } finally {
    if (current === revision) loading.value = false
  }
}
</script>

<template>
  <B24Button
    aria-label="Файлы проекта"
    title="Файлы проекта"
    icon="i-bx24-outline-folder"
    size="sm"
    color="air-tertiary-no-accent"
    @click="open = true"
  />
  <B24Modal v-model:open="open" title="Файлы проекта" description="Перед передачей удалите пароли, ключи и личные данные из всех файлов.">
    <template #body>
      <div class="flex flex-col gap-3 min-w-0">
        <div class="flex flex-wrap gap-2">
          <B24Badge v-for="name in Object.keys(props.files)" :key="name" class="max-w-full break-all whitespace-normal" :label="name" />
        </div>
        <B24Button class="self-start" label="Скачать проект в JSON" @click="download" />
        <label class="flex flex-col gap-2 text-sm">
          Проверить другой play-project.json
          <input type="file" accept=".json,application/json" class="max-w-full" :disabled="loading" @change="inspect">
        </label>
        <p class="text-sm">
          Только просмотр исходников. Файл останется в браузере. Код не запустится, текущий пример сохранится.
        </p>
        <p v-if="error" role="alert">{{ error }}</p>
        <template v-if="preview">
          <p role="status">Файлов в документе — {{ Object.keys(preview).length }}. Безопасность кода не проверена.</p>
          <details v-for="(source, name) in preview" :key="name">
            <summary class="cursor-pointer break-all">{{ name }}</summary>
            <pre class="text-sm whitespace-pre-wrap break-all select-text">{{ source }}</pre>
          </details>
        </template>
      </div>
    </template>
  </B24Modal>
</template>
