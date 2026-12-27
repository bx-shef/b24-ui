<script setup lang="ts">
import GuestProject from './GuestProject.vue'
import { ref, watch } from 'vue'
import { rememberExport, inspectBackup } from '../localBackup'
import { projectZip } from '../../../../docs/app/utils/playZip'
import { type Batch, checkedSnapshot } from '../playBatch'
import { difference } from '../playEditor'
import { type Operation, planFiles } from '../projectOperations'
import { maxDocumentBytes, readDocument } from '../projectDocument'

const props = defineProps<{
  files: Record<string, string>
  active: string
  editFile: (name: string) => boolean
  serialize: () => string | undefined
  commit: (batch: Batch, undo: boolean) => Promise<void>
}>()
const open = ref(false)
const gitOpen = ref(false)
const error = ref('')
const preview = ref<Record<string, string>>()
const recovery = ref<Batch>()
const notice = ref('')
const loading = ref(false)
const editing = ref<string>()
const filename = ref('')
const pending = ref<{ batch: Batch, target: string, undo: boolean }>()
const last = ref<Batch>()
let revision = 0

function reset() {
  revision++
  gitOpen.value = false
  recovery.value = undefined
  notice.value = ''
  preview.value = undefined
  editing.value = undefined
  pending.value = undefined
  filename.value = ''
  error.value = ''
  loading.value = false
}
watch(open, reset, { flush: 'sync' })

function edit(name: string) {
  if (props.editFile(name)) open.value = false
  else error.value = 'Сначала сохраните ручные изменения и дождитесь обновления редактора.'
}

function propose(action: Operation) {
  error.value = ''
  try {
    try {
      checkedSnapshot(props.files)
    } catch {
      error.value = 'Скопируйте исходники и сократите проект до 32 000 байт и каждый файл до 20 000 байт перед изменением файлов.'
      return
    }
    const batch = planFiles(props.files, action)
    pending.value = { batch, target: action.kind === 'rename' ? action.to : action.kind === 'remove' ? 'App.vue' : action.name, undo: false }
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Проверьте имя и импорты.'
  }
}

async function confirmChange() {
  const request = pending.value
  if (!request || loading.value) return
  loading.value = true
  error.value = ''
  try {
    await props.commit(request.batch, request.undo)
    last.value = request.undo ? undefined : request.batch
    edit(request.target)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Не удалось сохранить проект.'
  } finally {
    loading.value = false
  }
}

async function download(zip = false) {
  reset()
  try {
    const content = props.serialize()
    if (!content) {
      error.value = 'Откройте код и сохраните изменения перед скачиванием.'
      return
    }
    const link = document.createElement('a')
    const bytes = new TextEncoder().encode(content)
    const blob = zip ? new Blob([projectZip(readDocument(bytes))], { type: 'application/zip' }) : new Blob([bytes], { type: 'application/json' })
    link.href = URL.createObjectURL(blob)
    link.download = zip ? 'play-project.zip' : 'play-project.json'
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    link.click()
    if (!zip) {
      const current = revision
      loading.value = true
      try {
        await rememberExport(bytes)
        if (current === revision) notice.value = 'Копию можно восстановить в этом браузере.'
      } catch {
        if (current === revision) notice.value = 'Отпечаток не сохранён. Доступна отдельная копия без восстановления в редакторе.'
      } finally {
        if (current === revision) loading.value = false
      }
    }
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
    const json = file.name.endsWith('.json')
    let snapshot: string | undefined
    try {
      snapshot = checkedSnapshot(props.files)
    } catch {
      if (!json) throw new Error('Проверьте текущий проект.')
    }
    const bytes = new Uint8Array(await file.arrayBuffer())
    if (current !== revision) return
    if (!snapshot) {
      preview.value = readDocument(bytes)
      notice.value = 'Доступна отдельная копия. Проверьте размер и состав текущего проекта перед восстановлением.'
      return
    }
    if (snapshot !== checkedSnapshot(props.files)) throw new Error('Проект изменился.')
    if (json) {
      preview.value = readDocument(bytes)
      const result = await inspectBackup(bytes, props.files)
      if (current !== revision) return
      if (snapshot !== checkedSnapshot(props.files)) throw new Error('Проект изменился.')
      recovery.value = result.batch
      notice.value = result.identical
        ? 'Файлы совпадают с текущим проектом.'
        : result.batch
          ? 'Найдена копия из этого браузера. Проверьте код перед запуском.'
          : 'Отпечаток не найден. Доступен отдельный просмотр без замены проекта.'
    } else propose({ kind: 'create', name: file.name, source: new TextDecoder('utf-8', { fatal: true }).decode(bytes) })
  } catch {
    if (current === revision) error.value = 'Проверьте формат файла и повторите выбор.'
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
  <B24Modal v-model:open="open" :dismissible="!loading" :close="!loading" title="Файлы проекта" description="Перед передачей удалите пароли, ключи и личные данные из всех файлов.">
    <template #body>
      <div class="flex flex-col gap-3 min-w-0">
        <template v-if="pending">
          <p>Проверьте изменения. Пример перезапустится. Добавляйте только свои доверенные исходники. Код может обращаться к сети.</p>
          <details v-for="change in pending.batch.edits" :key="change.name" open>
            <summary class="cursor-pointer break-all">{{ change.name }} · {{ pending.undo ? 'Отменить' : change.query }}</summary>
            <pre class="max-h-48 overflow-auto text-sm whitespace-pre-wrap break-all select-text">{{ pending.undo ? difference(change.after, change.before) : difference(change.before, change.after) }}</pre>
          </details>
          <div class="flex gap-2">
            <B24Button :disabled="loading" label="Применить" @click="confirmChange" />
            <B24Button :disabled="loading" color="air-secondary" label="Отмена" @click="reset" />
          </div>
        </template>
        <form v-else-if="editing !== undefined" class="flex flex-col gap-3" @submit.prevent="propose(editing ? { kind: 'rename', name: editing, to: filename } : { kind: 'create', name: filename })">
          <label for="play-file-name" class="break-all">{{ editing ? 'Новое имя для ' + editing : 'Имя файла Vue или TypeScript' }}</label>
          <B24Input id="play-file-name" v-model="filename" placeholder="CompanyCard.vue" autofocus />
          <div class="flex gap-2">
            <B24Button type="submit" :label="editing ? 'Переименовать' : 'Создать'" />
            <B24Button color="air-secondary" label="Отмена" @click="reset" />
          </div>
        </form>
        <template v-else>
          <div v-for="name in Object.keys(files)" :key="name" class="flex items-center gap-1">
            <B24Button :label="name" :disabled="loading" :color="active === name ? 'air-selection' : 'air-tertiary-no-accent'" class="min-w-0 flex-1 justify-start" @click="edit(name)" />
            <template v-if="name !== 'App.vue'">
              <B24Button
                :aria-label="'Переименовать ' + name"
                :disabled="loading"
                size="sm"
                color="air-secondary"
                label="Имя"
                @click="reset(); editing = filename = name"
              />
              <B24Button
                :aria-label="'Удалить ' + name"
                :disabled="loading"
                size="sm"
                color="air-secondary"
                icon="i-bx24-outline-trashcan"
                @click="propose({ kind: 'remove', name })"
              />
            </template>
          </div>
          <div class="flex flex-wrap gap-2">
            <B24Button label="＋ Новый файл" :disabled="loading || Object.keys(files).length >= 8" @click="reset(); editing = ''" />
            <B24Button v-if="last" :disabled="loading" color="air-secondary" label="Отменить изменение файлов" @click="pending = { batch: last, target: 'App.vue', undo: true }" />
          </div>
          <label class="flex flex-col gap-2 text-sm">
            Добавить .vue, .ts или проверить play-project.json
            <input type="file" accept=".vue,.ts,.json,application/json" class="max-w-full" :disabled="loading" @change="inspect">
          </label>
          <p class="text-sm">Восстановить можно последние 20 неизменённых JSON из этого браузера. При скачивании сохраняется только отпечаток. Новый файл попадёт в ссылку после подтверждения. До 8 файлов и 32 000 байт на проект.</p>
          <div class="flex flex-wrap gap-2">
            <B24Button color="air-secondary" :disabled="loading" label="Скачать проект в JSON" @click="download()" />
            <B24Button color="air-secondary" :disabled="loading" label="Скачать ZIP" @click="download(true)" />
          </div>
          <p v-if="notice" role="status">{{ notice }}</p>
          <template v-if="preview">
            <GuestProject :files="preview" source="Локальный JSON" />
            <B24Button v-if="recovery" label="Сравнить и восстановить" :disabled="loading" @click="pending = { batch: recovery, target: 'App.vue', undo: false }" />
          </template>
        </template>
        <details v-if="open && !pending && !preview && editing === undefined" @toggle="gitOpen = ($event.target as HTMLDetailsElement).open">
          <summary class="cursor-pointer">Открыть из GitHub</summary>
          <GuestProject v-if="gitOpen" />
        </details>
        <p v-if="error" role="alert">{{ error }}</p>
      </div>
    </template>
  </B24Modal>
</template>
