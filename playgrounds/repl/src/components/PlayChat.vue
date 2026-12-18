<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'

const props = defineProps<{ code: string, vision: boolean, initial: boolean }>()
const open = defineModel<boolean>('open')
const emit = defineEmits<{ apply: [code: string] }>()
const messages = ref<{ user: boolean, text: string }[]>([])
const log = useTemplateRef('log')
const picker = useTemplateRef('picker')
const prompt = ref('')
const image = ref('')
const busy = ref(false)
const error = ref('')
type Revision = { before: string, after: string }
const undo = ref<Revision>()
const proposal = ref<Revision>()

function apply(revision: Revision) {
  if (revision.before !== props.code) {
    error.value = 'Код изменился. Повторите запрос.'
  } else {
    undo.value = revision
    emit('apply', revision.after)
  }
  proposal.value = undefined
}

async function attach(file?: File) {
  if (!file || busy.value) return
  error.value = ''
  image.value = ''
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    error.value = 'Выберите PNG, JPEG или WebP до 10 МБ.'
    return
  }
  busy.value = true
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const data = canvas.toDataURL('image/jpeg', 0.85)
    if (data.length > 800000) error.value = 'Снимок слишком большой. Обрежьте его и попробуйте снова.'
    else image.value = data
  } catch {
    error.value = 'Не удалось прочитать изображение.'
  } finally {
    busy.value = false
  }
}

function clear() {
  messages.value = []
  proposal.value = undefined
  undo.value = undefined
  prompt.value = ''
  image.value = ''
  error.value = ''
}

function paste(event: ClipboardEvent) {
  const file = event.clipboardData?.files[0]
  if (props.vision && file) {
    event.preventDefault()
    attach(file)
  }
}

function submitImage(event: KeyboardEvent) {
  if (event.key !== 'Enter' || event.isComposing || event.shiftKey || event.altKey) return
  if (event.ctrlKey || event.metaKey || (image.value && !prompt.value.trim())) {
    event.preventDefault()
    send()
  }
}

async function send() {
  if (proposal.value || busy.value || (!prompt.value.trim() && !image.value)) return
  const before = props.code
  const text = prompt.value.trim() || 'Собери интерфейс по скриншоту'
  busy.value = true
  error.value = ''
  try {
    const history = messages.value.slice(-6).map(entry => `${entry.user ? 'Пользователь' : 'AI'}: ${entry.text}`).join('\n').slice(-4000)
    const response = await fetch('../api/ai/play', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ history, prompt: text, code: before, image: image.value || undefined }),
      signal: AbortSignal.timeout(95000)
    })
    if (!response.ok) {
      error.value = response.status === 429
        ? 'Слишком много запросов. Попробуйте позже.'
        : before.length > 20000 ? 'Сократите App.vue до 20 000 знаков.' : 'Не удалось собрать пример. Уточните запрос или повторите позже.'
      return
    }
    const result = await response.json()
    if (props.code !== before) {
      error.value = 'За время ответа код изменился. Отправьте запрос ещё раз.'
      return
    }
    if (result.code) {
      const revision = { before, after: result.code }
      if (props.initial || undo.value?.after === before) apply(revision)
      else proposal.value = revision
    }
    messages.value.push({ user: true, text: image.value ? `📎 ${text}` : text }, { user: false, text: result.message })
    prompt.value = ''
    if (result.code) image.value = ''
    await nextTick()
    log.value?.scrollTo(0, log.value.scrollHeight)
  } catch {
    error.value = 'Нет ответа от помощника. Повторите запрос позже.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <B24Sidebar
    v-model:open="open"
    :inert="!open"
    side="right"
    title="Спросить AI"
    rail
    breakpoint="xl"
    :style="{ '--sidebar-width': '26rem' }"
    :b24ui="{ root: 'play-chat base-mode bg-(--ui-color-gray-02) dark:bg-(--ui-color-base-black-fixed)', body: 'overflow-hidden', actions: 'gap-0.5' }"
  >
    <template #actions>
      <B24Tooltip v-if="messages.length || image || prompt" text="Очистить беседу">
        <B24Button
          icon="i-bx24-outline-trashcan"
          size="sm"
          color="air-tertiary"
          aria-label="Очистить беседу"
          :disabled="busy"
          @click="clear"
        />
      </B24Tooltip>
    </template>
    <template #close>
      <B24Tooltip text="Закрыть" :kbds="['meta', 'i']">
        <B24Button
          icon="i-bx24-outline-close-chat"
          aria-label="Закрыть"
          size="sm"
          color="air-tertiary"
          :b24ui="{ baseLine: '[--ui-btn-icon-size:26px]' }"
          @click="open = false"
        />
      </B24Tooltip>
    </template>
    <div ref="log" role="log" class="min-h-0 flex-1 space-y-3 overflow-y-auto text-sm wrap-anywhere">
      <p>Опишите интерфейс{{ vision ? ' или вставьте скриншот' : '' }}. Помощник заменит App.vue и покажет результат.</p>
      <B24Button
        v-if="!messages.length"
        label="Кнопка с модальным окном"
        size="sm"
        color="air-secondary-no-accent"
        @click="prompt = 'Собери кнопку «Создать» с модальным окном и полем имени'"
      />
      <p v-for="(entry, index) in messages" :key="index" :class="entry.user && 'rounded-lg bg-elevated p-3'">
        {{ entry.text }}
      </p>
      <div v-if="proposal" class="space-y-2">
        <p>Новый макет заменит весь App.vue. Пользовательская логика и компоненты могут исчезнуть.</p>
        <details>
          <summary>Посмотреть код</summary>
          <pre class="overflow-auto text-xs">{{ proposal.after }}</pre>
        </details>
        <div class="flex flex-wrap gap-2">
          <B24Button label="Применить" size="sm" @click="apply(proposal)" />
          <B24Button label="Оставить свой код" size="sm" color="air-secondary-no-accent" @click="proposal = undefined" />
        </div>
      </div>
      <B24Button
        v-else-if="undo && code === undo.after"
        label="Вернуть прежний код"
        size="sm"
        color="air-secondary-no-accent"
        :disabled="busy"
        @click="emit('apply', undo.before); undo = undefined"
      />
    </div>
    <p v-if="error" role="alert" class="text-sm text-error">
      {{ error }}
    </p>
    <div v-if="image" class="flex items-center justify-between">
      <img class="max-h-20 max-w-1/2" :src="image" alt="Скриншот для отправки">
      <B24Button label="Убрать" size="sm" :disabled="busy" @click="image = ''" />
    </div>
    <p class="text-xs text-description">
      Запрос, код App.vue{{ vision ? ' и приложенный снимок' : '' }} получит AI-сервис. Удалите секреты и личные данные.
    </p>
    <B24ChatPrompt
      v-model="prompt"
      :autofocus="open"
      :rows="3"
      :disabled="busy"
      maxlength="2000"
      aria-label="Запрос"
      placeholder="Что собрать или изменить?"
      class="w-full"
      size="sm"
      variant="outline"
      @paste="paste"
      @keydown="submitImage"
      @submit="send"
    >
      <template #footer>
        <div class="flex w-full justify-between gap-2">
          <template v-if="vision">
            <input ref="picker" type="file" hidden accept="image/png,image/jpeg,image/webp" @change="attach(picker?.files?.[0]); picker!.value = ''">
            <B24Button label="Скриншот" color="air-secondary-no-accent" :disabled="busy" @click="picker?.click()" />
          </template>
          <B24Button label="Отправить" :loading="busy" :disabled="!!proposal || busy || (!prompt.trim() && !image)" @click="send" />
        </div>
      </template>
    </B24ChatPrompt>
  </B24Sidebar>
</template>

<style>
.play-chat {
  border-inline-start: 2px solid;
  border-image: linear-gradient(90deg, #6e5bff, #3fa9ff, #7cffe4) 1;
}
</style>
