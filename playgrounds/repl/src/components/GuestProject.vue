<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'
import { readDocument } from '../projectDocument'
import { gitProject, loadGitProject } from '../gitProject'
import { mountGuest } from '../guestFrame'

const props = defineProps<{ files?: Record<string, string>, github?: string, source?: string }>()
const url = ref(props.github ?? '')
const loaded = ref<Record<string, string>>()
const original = computed(() => props.files ?? loaded.value)
const draft = ref<Record<string, string>>()
const sources = computed(() => draft.value ?? original.value)
const link = computed(() => {
  try {
    return gitProject(url.value.trim())
  } catch {
    return undefined
  }
})
const host = useTemplateRef('host')
const status = ref('')
const loading = ref(false)
const running = ref(false)
let close: (() => void) | undefined
let request: AbortController | undefined

function stop() {
  request?.abort()
  request = undefined
  close?.()
  close = undefined
  running.value = false
  loading.value = false
  status.value = ''
}
watch([url, () => props.files], () => {
  stop()
  loaded.value = undefined
  draft.value = undefined
}, { flush: 'sync' })
onBeforeUnmount(stop)

async function download() {
  stop()
  const controller = new AbortController()
  request = controller
  loading.value = true
  try {
    const result = await loadGitProject(url.value.trim(), controller.signal)
    if (!controller.signal.aborted) loaded.value = result
  } catch (cause) {
    if (!controller.signal.aborted) status.value = cause instanceof Error ? cause.message : 'Ошибка загрузки.'
  } finally {
    if (request === controller) loading.value = false
  }
}

async function share() {
  if (!link.value) return
  const target = new URL('./', location.href)
  target.hash = link.value.hash
  try {
    await navigator.clipboard.writeText(target.href)
    status.value = 'Ссылка Play скопирована.'
  } catch {
    status.value = target.href
  }
}

function edit() {
  stop()
  draft.value = draft.value ? undefined : { ...original.value }
}

function save() {
  if (!draft.value) return
  try {
    const bytes = new TextEncoder().encode(JSON.stringify(['b24-play/1', Object.entries(draft.value)]))
    readDocument(bytes)
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([bytes], { type: 'application/json' }))
    link.download = 'play-project.json'
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    link.click()
  } catch {
    status.value = 'Проверьте App.vue и размер копии. До 20 000 байт на файл и 32 000 на проект.'
  }
}

function run() {
  stop()
  if (!sources.value || !host.value) return
  running.value = true
  status.value = 'Подготовка просмотра…'
  try {
    close = mountGuest(host.value, sources.value, (message) => {
      running.value = !!host.value?.childElementCount
      status.value = message
    })
  } catch {
    running.value = false
    status.value = 'Не удалось открыть изолированный просмотр.'
  }
}
</script>

<template>
  <div class="flex min-w-0 flex-col gap-3 text-sm">
    <template v-if="!props.files">
      <label class="flex flex-col gap-2">
        Проект из GitHub
        <input
          v-model="url"
          type="text"
          maxlength="1024"
          autocomplete="off"
          class="w-full rounded-lg border p-2"
          placeholder="https://github.com/…/blob/…/play-project.json"
        >
      </label>
      <p v-if="link" class="break-all">{{ link.file }}</p>
      <p v-else>Откройте публичный play-project.json на GitHub, нажмите Y и вставьте ссылку с полным SHA коммита. В пути допустимы латинские буквы, цифры, точка, дефис и подчёркивание.</p>
      <p v-if="link && !sources">Браузер запросит файл на raw.githubusercontent.com без авторизации. GitHub увидит ваш IP и путь к файлу.</p>
      <div class="flex flex-wrap gap-2">
        <B24Button v-if="!sources" :disabled="!link || loading" label="Загрузить с GitHub" @click="download" />
        <B24Button v-if="loading" label="Отмена" color="air-secondary" @click="stop" />
        <B24Button v-if="link" label="Скопировать ссылку Play" color="air-secondary" @click="share" />
      </div>
    </template>
    <template v-if="sources">
      <p class="break-all">{{ source || 'Файлы GitHub' }} · Файлов — {{ Object.keys(sources).length }}</p>
      <details v-for="(code, name) in sources" :key="name">
        <summary class="cursor-pointer break-all">{{ name }}</summary>
        <textarea
          v-if="draft"
          v-model="draft[name]"
          :aria-label="String(name)"
          rows="8"
          maxlength="20000"
          class="w-full rounded-lg border p-2 font-mono"
          @input="stop"
        />
        <pre v-else class="max-h-60 overflow-auto whitespace-pre-wrap break-all select-text">{{ code }}</pre>
      </details>
      <div class="flex flex-wrap gap-2">
        <B24Button color="air-secondary" :label="draft ? 'Сбросить правки копии' : 'Изменить отдельную копию'" @click="edit" />
        <B24Button v-if="draft" color="air-secondary" label="Скачать копию JSON" @click="save" />
      </div>
      <p v-if="draft">Правки временные. Раскройте файл для редактирования и скачайте копию перед выходом. Исходный проект останется без изменений.</p>
      <p>Отдельный просмотр поддерживает простую разметку, B24Button, B24Badge и локальные действия. Произвольный JavaScript не выполняется.</p>
      <B24Button v-if="!running" label="Запустить изолированно" @click="run" />
      <B24Button v-else label="Остановить просмотр" color="air-secondary" @click="stop" />
    </template>
    <p v-if="status" role="status" class="break-all">{{ status }}</p>
    <div ref="host" />
  </div>
</template>
