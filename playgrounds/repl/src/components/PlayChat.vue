<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { useEventListener } from '@vueuse/core'
import { useSpeechRecognition } from '../../../../src/runtime/composables/useSpeechRecognition'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ code: string, example?: { tags: string[], summary: string, ideas: string[] }, vision: boolean, initial: boolean }>()
const open = defineModel<boolean>('open')
const emit = defineEmits<{ apply: [code: string] }>()
const messages = ref<{ user: boolean, text: string, sources?: { name: string, slug: string }[] }[]>([])
const log = useTemplateRef('log')
const picker = useTemplateRef('picker')
const prompt = ref('')
const image = ref('')
const busy = ref(false)
const error = ref('')
type Revision = { before: string, after: string }
const undo = ref<Revision>()
const proposal = ref<Revision>()

const dictating = ref(false)
const { isAvailable, isListening, start, stop, abort } = useSpeechRecognition({
  lang: 'ru-RU',
  continuous: false,
  interimResults: false
}, {
  onResult({ text }) {
    if (!open.value || !dictating.value) return
    const combined = [prompt.value.trimEnd(), text.trim()].filter(Boolean).join(' ')
    if (combined.length > 2000) {
      error.value = 'Фраза не добавлена. Сократите запрос до 2000 знаков.'
      return
    }
    prompt.value = combined
  },
  onError(reason) {
    if (!dictating.value) return
    cancelDictation()
    if (reason === 'not-allowed' || reason === 'service-not-allowed') error.value = 'Разрешите браузеру доступ к микрофону.'
    else if (reason === 'no-speech') error.value = 'Речь не слышна. Попробуйте ещё раз.'
    else error.value = 'Диктовка недоступна. Повторите позже или введите текст.'
  },
  onEnd() {
    dictating.value = false
  }
})

async function dictate() {
  if (dictating.value) {
    if (isListening.value) await stop()
    else cancelDictation()
    return
  }
  error.value = ''
  dictating.value = true
  if (!await start()) dictating.value = false
}

function cancelDictation() {
  if (!dictating.value) return
  dictating.value = false
  abort()
}

watch(open, (visible) => {
  if (!visible) cancelDictation()
})
useEventListener(document, 'visibilitychange', () => {
  if (document.hidden) cancelDictation()
})

const imageTypes = ['image/png', 'image/jpeg', 'image/webp']
const blocked = computed(() => !!proposal.value || busy.value || (image.value ? !props.vision : !prompt.value.trim()))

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
  if (!props.vision || !file || busy.value || dictating.value) return
  error.value = ''
  image.value = ''
  if (!imageTypes.includes(file.type) || file.size > 10 * 1024 * 1024) {
    error.value = 'Выберите PNG, JPEG или WebP до 10 МБ.'
    return
  }
  busy.value = true
  try {
    const bitmap = await createImageBitmap(file)
    try {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!
      // Dense screenshots can exceed the transport limit even after the first resize.
      for (const maxSide of [1600, 1200, 960, 720]) {
        const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
        canvas.width = Math.max(1, Math.round(bitmap.width * scale))
        canvas.height = Math.max(1, Math.round(bitmap.height * scale))
        ctx.fillStyle = 'white'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
        const data = canvas.toDataURL('image/jpeg', 0.85)
        if (data.length <= 800000) {
          image.value = data
          return
        }
      }
      error.value = 'Снимок слишком большой. Обрежьте его и попробуйте снова.'
    } finally {
      bitmap.close()
    }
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
  if (!props.vision || !event.clipboardData) return
  const file = Array.from(event.clipboardData.files).find(item => imageTypes.includes(item.type))
  if (file) {
    if (!event.clipboardData.getData('text/plain')) event.preventDefault()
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

async function send(question?: string) {
  const explain = !!question
  if (dictating.value || (explain ? proposal.value || busy.value : blocked.value)) return
  const before = props.code
  const text = question || prompt.value.trim() || 'Собери интерфейс по скриншоту'
  busy.value = true
  error.value = ''
  try {
    const history = explain ? '' : messages.value.slice(-6).map(entry => `${entry.user ? 'Пользователь' : 'AI'}: ${entry.text}`).join('\n').slice(-4000)
    const response = await fetch('../api/ai/play', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ history, prompt: text, code: before, tags: props.example?.tags, explain, image: explain ? undefined : image.value || undefined }),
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
    if (!explain && result.code) {
      const revision = { before, after: result.code }
      if (props.initial || undo.value?.after === before) apply(revision)
      else proposal.value = revision
    }
    messages.value.push({ user: true, text: !explain && image.value ? `📎 ${text}` : text }, { user: false, text: result.message, sources: result.sources })
    if (!explain) {
      prompt.value = ''
      if (result.code) image.value = ''
    }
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
    v-bind="$attrs"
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
          :disabled="busy || dictating"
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
      <p>{{ example?.summary || 'Могу разобрать текущий App.vue или собрать новый интерфейс.' }}</p>
      <B24Button
        label="Разобрать пример с AI"
        size="sm"
        color="air-secondary-no-accent"
        :disabled="busy || dictating || !!proposal || !code.trim()"
        @click="send('Объясни текущий пример и предложи улучшения')"
      />
      <div v-if="example && !messages.length" class="flex flex-wrap gap-2">
        <B24Button
          v-for="idea in example.ideas"
          :key="idea"
          :label="idea"
          size="sm"
          color="air-tertiary"
          :disabled="busy || dictating"
          @click="send(idea)"
        />
      </div>
      <div v-for="(entry, index) in messages" :key="index">
        <p class="whitespace-pre-line" :class="entry.user && 'rounded-lg bg-elevated p-3'">
          {{ entry.text }}
        </p>
        <div v-if="entry.sources?.length" class="mt-2 flex flex-wrap gap-2 text-xs">
          Документация
          <a
            v-for="source in entry.sources"
            :key="source.slug"
            :href="`../docs/components/${source.slug}/`"
            target="_blank"
            rel="noopener noreferrer"
            class="underline"
          >{{ source.name }}</a>
        </div>
      </div>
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
        :disabled="busy || dictating"
        @click="emit('apply', undo.before); undo = undefined"
      />
    </div>
    <p v-if="error" role="alert" class="text-sm text-error">
      {{ error }}
    </p>
    <div v-if="image" class="flex items-center justify-between">
      <img class="max-h-20 max-w-1/2" :src="image" alt="Скриншот для отправки">
      <B24Button label="Убрать" size="sm" :disabled="busy || dictating" @click="image = ''" />
    </div>
    <p class="text-xs text-description">
      Запрос, код App.vue{{ vision ? ' и приложенный снимок' : '' }} получит AI-сервис. Удалите секреты и личные данные. Используйте только доверенные примеры.
    </p>
    <div v-if="isAvailable" class="flex items-center gap-2">
      <B24Button
        type="button"
        size="sm"
        :icon="dictating ? 'i-bx24-outline-stop-l' : 'i-bx24-outline-microphone-on'"
        :label="dictating ? 'Стоп' : 'Диктовать'"
        color="air-secondary-no-accent"
        :disabled="busy || !!proposal"
        @click="dictate"
      />
      <span role="status" class="text-xs text-description">
        {{ dictating ? (isListening ? 'Говорите. Текст появится после паузы.' : 'Жду микрофон…') : 'Браузер может передать речь своему сервису распознавания.' }}
      </span>
    </div>
    <B24ChatPrompt
      v-model="prompt"
      :autofocus="open"
      :rows="3"
      :disabled="busy || dictating"
      maxlength="2000"
      aria-label="Запрос"
      placeholder="Что собрать или изменить?"
      class="w-full"
      size="sm"
      variant="outline"
      @paste="paste"
      @keydown="submitImage"
      @submit="send()"
    >
      <template #footer>
        <div class="flex w-full justify-between gap-2">
          <B24Button label="Прикрепить скриншот" size="sm" color="air-secondary-no-accent" :disabled="busy || dictating || !vision" @click="picker?.click()" />
          <B24Button label="Отправить" size="sm" :loading="busy" :disabled="blocked || dictating" @click="send()" />
        </div>
      </template>
    </B24ChatPrompt>
    <p v-if="vision" class="text-xs text-description">
      PNG, JPEG или WebP до 10 МБ · Ctrl+V / ⌘V
    </p>
    <p v-else role="status" class="text-xs">
      Распознавание скриншотов отключено.
    </p>
  </B24Sidebar>
  <input
    v-if="vision"
    ref="picker"
    type="file"
    hidden
    :accept="imageTypes.join(',')"
    @change="attach(picker?.files?.[0]); picker!.value = ''"
  >
</template>

<style>
.play-chat {
  border-inline-start: 2px solid;
  border-image: linear-gradient(90deg, #6e5bff, #3fa9ff, #7cffe4) 1;
}
</style>
