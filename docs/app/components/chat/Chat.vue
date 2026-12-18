<script setup lang="ts">
import type { ToolUIPart, DynamicToolUIPart } from 'ai'
import { DefaultChatTransport, isToolUIPart, isReasoningUIPart, isTextUIPart, getToolName } from 'ai'
import { useChat as useAIChat } from '@ai-sdk/vue'
import { useMemoize } from '@vueuse/core'
import type { ChatPromptQueueItem, IconProp } from '@bxshefby/b24ui-nuxt'
import { getTextFromMessage, isPartStreaming, isToolStreaming } from '@bxshefby/b24ui-nuxt/utils/ai'
import type { DocsChatMessage } from '~~/server/api/ai.post'
import { devRequestFromPart } from '~~/shared/devRequest'
import { isPromoPlaygroundAnswer } from '../../utils/promo-playground'
import { findPromoScenario } from '../../utils/promo-scenarios'

const input = ref('')
const maxPromptLength = 2000

const config = useRuntimeConfig()
const toast = useToast()
const { track } = useAnalytics()
const { open, messages, pending, currentPage, draft } = useChat()

// Вопрос из ссылки или промпт — в поле ввода, без отправки.
watch(draft, (value) => {
  if (!value) return

  if (!value.append || !input.value.trim()) {
    input.value = value.text
  } else if (!input.value.includes(value.text)) {
    input.value = `${input.value}\n\n${value.text}`
  }
  draft.value = null
}, { immediate: true })
const { framework } = useFrameworks()

// app.vue монтирует панель при первом открытии, поэтому `open` уже true и боковая панель рисуется раскрытой,
// без изменения ширины, на которое мог бы опереться переход. Держим её закрытой на один кадр отрисовки
// (два requestAnimationFrame, как делает Transition во Vue), и первое открытие выезжает так же, как все следующие.
const painted = ref(false)
onMounted(() => requestAnimationFrame(() => requestAnimationFrame(() => (painted.value = true))))

const panelOpen = computed({
  get: () => painted.value && open.value,
  set: (value: boolean) => (open.value = value)
})

const minChatWidth = 25
const maxChatWidth = 50
const chatWidth = ref(34)
const chatSurface = 'bg-(--ui-color-gray-02) dark:bg-(--ui-color-base-black-fixed)'
const dragging = ref(false)
let dragStart = { x: 0, width: 0 }

function setChatWidth(width: number) {
  chatWidth.value = Math.min(maxChatWidth, Math.max(minChatWidth, width))
}

function startResize(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return

  const handle = event.currentTarget as HTMLElement
  handle.focus()
  handle.setPointerCapture(event.pointerId)
  dragStart = { x: event.clientX, width: chatWidth.value }
  dragging.value = true
}

function resizeChat(event: PointerEvent) {
  const handle = event.currentTarget as HTMLElement
  if (!handle.hasPointerCapture(event.pointerId)) return

  const direction = getComputedStyle(handle).direction === 'rtl' ? 1 : -1
  setChatWidth(dragStart.width + direction * (event.clientX - dragStart.x) / window.innerWidth * 100)
}

function resizeChatWithKey(event: KeyboardEvent) {
  const handle = event.currentTarget as HTMLElement
  const rtl = getComputedStyle(handle).direction === 'rtl'
  const step = event.shiftKey ? 5 : 1
  const widths = {
    ArrowLeft: chatWidth.value + (rtl ? -step : step),
    ArrowRight: chatWidth.value + (rtl ? step : -step),
    Home: minChatWidth,
    End: maxChatWidth
  }
  const width = widths[event.key as keyof typeof widths]
  if (typeof width !== 'number') return

  event.preventDefault()
  setChatWidth(width)
}

watch(panelOpen, (value) => {
  if (!value) dragging.value = false
})

let _skipSync = false

const { messages: chatMessages, status, sendMessage, regenerate, stop, clearError } = useAIChat<DocsChatMessage>({
  messages: messages.value,
  transport: new DefaultChatTransport<DocsChatMessage>({
    api: `${config.public.baseUrl}/api/ai`,
    body: () => ({ framework: framework.value })
  }),
  onError: (error) => {
    let message = error.message
    if (typeof message === 'string' && message[0] === '{') {
      try {
        message = JSON.parse(message).message || message
      } catch {
        // оставляем исходный текст
      }
    }

    toast.add({
      description: message,
      icon: 'i-bx24-outline-alert',
      color: 'air-primary-alert',
      duration: 0
    })
  },
  onFinish: ({ message, messages: history, isAbort, isError, finishReason }) => {
    _skipSync = true
    if (!isAbort && !isError && finishReason !== 'interrupted' && !message.parts.some(isTextUIPart) && promoScenarioFor(message)) {
      const reply: DocsChatMessage = { ...message, parts: [...message.parts, { type: 'text', text: '' }] }
      chatMessages.value = [...history.filter(entry => entry.id !== reply.id), reply]
    }
    messages.value = chatMessages.value
    nextTick(() => {
      _skipSync = false
    })
  }
})

const canClear = computed(() => messages.value.length > 0)

// Сообщения, отправленные во время ответа, ждут здесь: `B24ChatPrompt` ставит отправку в очередь, пока чат занят,
// а AI SDK иначе начал бы второй запрос рядом с текущим. Вопрос в очереди помнит страницу, с которой его задали.
const queue = ref<ChatPromptQueueItem[]>([])

watch(() => queue.value.length, () => {
  for (const item of queue.value) {
    item.currentPage ??= currentPage.value
  }
})

function send(text: string, page: string) {
  track('AI Chat Message Sent')

  sendMessage({ text, metadata: { currentPage: page } })
}

function sendNext() {
  const next = queue.value.shift()
  if (next) {
    send(next.text.trim(), next.currentPage)
  }
}

function onSubmit() {
  const text = input.value.trim()
  if (!text || dictating.value) {
    return
  }

  input.value = ''
  send(text, currentPage.value)
}

watch(status, (value) => {
  if (value === 'ready') {
    sendNext()
  }
})

// Сообщение из очереди, выбранное «отправить сейчас», стоит первым и уходит, когда текущий ответ остановлен
function onSend() {
  if (status.value === 'submitted' || status.value === 'streaming') {
    stop()
  } else {
    sendNext()
  }
}

// Синхронизация внешних сообщений (поиск → чат, «Объяснить с AI») с экземпляром чата.
// Если последнее — от пользователя, ответ запрашивается автоматически.
// _skipSync не даёт циклу замкнуться, когда onFinish пишет обратно в общий ref.
watch(messages, (newMessages) => {
  if (_skipSync) return

  // Вопрос из палитры поиска во время ответа ждёт в очереди: синхронизация перезапустила бы ответ на полуслове
  const last = newMessages.at(-1)
  if (last?.role === 'user' && (status.value === 'submitted' || status.value === 'streaming')) {
    pending.value = false
    queue.value.push({ text: getTextFromMessage(last), currentPage: last.metadata?.currentPage ?? currentPage.value })
    return
  }

  chatMessages.value = newMessages
  if (chatMessages.value.at(-1)?.role === 'user') {
    pending.value = false
    regenerate()
  }
})

// Вопрос, заданный до создания панели (первое открытие из поиска или «Объяснить с AI»), уже лежит в
// начальных сообщениях, и наблюдатель выше его прихода не видел. Только он: висящий вопрос пользователя
// из прошлой сессии не должен уходить сам при каждой загрузке.
onMounted(() => {
  if (pending.value) {
    pending.value = false
    regenerate()
  }
})

type ToolPart = ToolUIPart | DynamicToolUIPart
type ToolState = ToolPart['state']

function getToolMessage(state: ToolState, toolName: string, input: Record<string, string | undefined>) {
  const done = state === 'output-available'
  const search = done ? 'Поиск выполнен' : 'Ищу'
  const read = done ? 'Прочитано' : 'Читаю'

  return {
    'b24-ui-search-components': `${search}: компоненты${input.category ? ` (${input.category})` : ''}${input.search ? ` по запросу «${input.search}»` : ''}`,
    'b24-ui-search-composables': `${search}: composables${input.search ? ` по запросу «${input.search}»` : ''}`,
    'b24-ui-search-documentation': `${search}: документация${input.section ? ` (${input.section})` : ''}${input.search ? ` по запросу «${input.search}»` : ''}`,
    'b24-ui-search-icons': `${search}: иконки${(input.search || input.query) ? ` по запросу «${input.search || input.query}»` : ''}`,
    'b24-ui-get-icon': `${read}: иконка ${input.name || ''}`,
    'b24-ui-get-component': `${read}: компонент ${upperName(input.componentName || '')}`,
    'b24-ui-get-component-metadata': `${read}: метаданные компонента ${upperName(input.componentName || '')}`,
    'b24-ui-list-templates': `${search}: шаблоны${input.category ? ` (${input.category})` : ''}`,
    'b24-ui-get-template': `${read}: шаблон ${upperName(input.templateName || '')}`,
    'b24-ui-get-documentation-page': `${read}: страница ${input.path || ''}`,
    'b24-ui-get-migration-guide': `${read}: руководство по миграции`,
    'b24-ui-list-examples': `${search}: примеры`,
    'b24-ui-get-example': `${read}: пример ${upperName(input.exampleName || '')}`,
    'request_development': done ? 'Запрос на разработку подготовлен' : state === 'output-error' ? 'Не удалось подготовить запрос на разработку' : 'Готовлю запрос на разработку…'
  }[toolName] || `${search}: ${toolName}`
}

const getCachedToolMessage = useMemoize((state: ToolState, toolName: string, input: string) =>
  getToolMessage(state, toolName, JSON.parse(input))
)

function getToolText(part: ToolPart) {
  return getCachedToolMessage(part.state, getToolName(part), JSON.stringify(part.input || {}))
}

function getToolIcon(part: ToolPart): IconProp {
  const toolName = getToolName(part)

  const iconMap: Record<string, IconProp> = {
    'b24-ui-get-component': 'i-bx24-outline-file',
    'b24-ui-get-component-metadata': 'i-bx24-outline-file',
    'b24-ui-get-template': 'i-bx24-outline-file',
    'b24-ui-get-documentation-page': 'i-bx24-outline-file',
    'b24-ui-get-migration-guide': 'i-bx24-outline-file',
    'b24-ui-get-example': 'i-bx24-outline-file',
    'b24-ui-get-icon': 'i-bx24-outline-file'
  }

  return iconMap[toolName] || 'i-bx24-outline-search'
}

// Результат `request_development` рисуется карточкой. Адрес формы в неё не передаётся: он константа окна.
function devRequestOf(part: ToolPart) {
  return devRequestFromPart(getToolName(part), part)
}

const busy = computed(() => status.value === 'submitted' || status.value === 'streaming')
const { isAvailable: dictationAvailable, dictating, isStopping: dictationStopping, toggle: toggleDictation, message: dictationMessage } = useChatDictation(input, computed(() => panelOpen.value && !busy.value), maxPromptLength)

function askQuestion(question: string) {
  if (dictating.value) return
  input.value = question
  onSubmit()
}

// Боковая панель держит содержимое смонтированным при закрытии, поэтому `autofocus` сработал бы один раз:
// возвращаем фокус в поле при каждом открытии.
const promptRef = useTemplateRef('promptRef')

watch(open, (value) => {
  if (value) {
    nextTick(() => {
      promptRef.value?.textareaRef?.focus()
    })
  }
})

const suggestions = [
  {
    category: 'Компоненты',
    items: [
      'Как собрать макет дашборда?',
      'Как сделать таблицу с постраничной навигацией?',
      'Как создать форму с валидацией?'
    ]
  },
  {
    category: 'Composables',
    items: [
      'Как показать уведомление (toast)?',
      'Как задать горячие клавиши?',
      'Как открыть модальное окно из кода?'
    ]
  }
]

function promoScenarioFor(message: DocsChatMessage) {
  const index = chatMessages.value.findIndex(entry => entry.id === message.id)
  const request = chatMessages.value.slice(0, index === -1 ? undefined : index).findLast(entry => entry.role === 'user')
  return request && findPromoScenario(getTextFromMessage(request))
}

function clearMessages() {
  if (status.value === 'streaming' || status.value === 'submitted') {
    stop()
  }
  messages.value = []
  chatMessages.value = []
  queue.value = []
  // Неудачный ответ иначе оставил бы пустое поле ввода заблокированным
  clearError()
}
</script>

<template>
  <B24Sidebar
    id="docs-chat-sidebar"
    v-model:open="panelOpen"
    side="right"
    title="Спросить AI"
    rail
    breakpoint="xl"
    :style="{ '--sidebar-width': `${chatWidth}vw` }"
    :transition="!dragging"
    :b24ui="{
      root: `vsk-chat base-mode ${chatSurface}`,
      body: `p-0 scrollbar-thin scrollbar-transparent custom-scrollbar-transparent ${chatSurface}`,
      actions: 'gap-0.5'
    }"
  >
    <template #rail="{ state }">
      <div
        v-if="state === 'expanded'"
        role="separator"
        tabindex="0"
        aria-label="Ширина бокового чата"
        aria-controls="docs-chat-sidebar"
        aria-orientation="vertical"
        :aria-valuemin="minChatWidth"
        :aria-valuemax="maxChatWidth"
        :aria-valuenow="Math.round(chatWidth)"
        :aria-valuetext="`${Math.round(chatWidth)}% ширины окна`"
        class="absolute inset-y-0 start-0 z-20 flex w-4 -translate-x-1/2 touch-none cursor-col-resize select-none items-center justify-center outline-hidden hover:bg-(--ui-color-divider-default) focus-visible:bg-(--ui-color-divider-default) rtl:translate-x-1/2"
        @pointerdown="startResize"
        @pointermove="resizeChat"
        @lostpointercapture="dragging = false"
        @keydown="resizeChatWithKey"
      >
        <span aria-hidden="true" class="h-8 w-1 rounded-full bg-(--ui-color-divider-accent)" />
      </div>
    </template>

    <template #actions>
      <B24Tooltip v-if="canClear" text="Очистить беседу">
        <B24Button
          icon="i-bx24-outline-trashcan"
          size="sm"
          color="air-tertiary"
          aria-label="Очистить беседу"
          :b24ui="{ baseLine: '[--ui-btn-icon-size:19px]' }"
          @click="clearMessages"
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

    <B24Theme
      :b24ui="{
        prose: {
          p: { base: 'my-2 text-sm/6' },
          li: { base: 'my-0.5 text-sm/6' },
          ul: { base: 'my-2' },
          ol: { base: 'my-2' },
          h1: { base: 'text-xl mb-4' },
          h2: { base: 'text-lg mt-6 mb-3' },
          h3: { base: 'text-base mt-4 mb-2' },
          h4: { base: 'text-sm mt-3 mb-1.5' },
          code: { base: 'text-xs' },
          pre: { root: 'my-2', base: 'text-xs/5' },
          table: { root: 'my-2' },
          hr: { base: 'my-4' }
        }
      }"
    >
      <B24ChatMessages
        should-auto-scroll
        :messages="chatMessages"
        :status="status"
        compact
        class="px-4 pt-4 gap-2"
        :user="{ variant: 'message', b24ui: { container: 'max-w-full' } }"
        :assistant="{ variant: 'system', b24ui: { container: 'max-w-full' } }"
        :b24ui="{ footer: `-mx-4 px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] ${chatSurface}` }"
      >
        <template v-if="!chatMessages.length" #default>
          <div class="flex flex-col gap-6">
            <B24PageLinks
              v-for="category in suggestions"
              :key="category.category"
              :title="category.category"
              :links="category.items.map(item => ({ label: item, onClick: () => askQuestion(item) }))"
            />
          </div>
        </template>

        <template #indicator>
          <div class="vsk-chat-wait flex items-center gap-1.5">
            <ChatIndicator />

            <B24ChatShimmer text="Думаю…" class="text-sm" />
          </div>
        </template>

        <template #part="{ part, index, message, streaming }">
          <B24ChatReasoning
            v-if="isReasoningUIPart(part)"
            :text="part.text"
            :streaming="isPartStreaming(part, streaming)"
            icon="i-bx24-outline-ai-stars"
            chevron="leading"
          >
            <ChatMarkdown
              :value="part.text"
              :streaming="isPartStreaming(part, streaming)"
            />
          </B24ChatReasoning>

          <template v-else-if="isTextUIPart(part) && message.role === 'assistant'">
            <template v-if="promoScenarioFor(message) || isPromoPlaygroundAnswer(getTextFromMessage(message))">
              <ChatAnswer
                v-if="index === message.parts.findIndex(isTextUIPart)"
                :value="getTextFromMessage(message)"
                :streaming="streaming"
                :scenario="promoScenarioFor(message)"
              />
            </template>
            <ChatMarkdown v-else-if="part.text" :value="part.text" :streaming="isPartStreaming(part, streaming)" />
          </template>

          <ChatDevRequest
            v-else-if="isToolUIPart(part) && devRequestOf(part)"
            :summary="devRequestOf(part)!.summary"
            :kind="devRequestOf(part)!.kind"
            :announce="busy"
          />

          <B24ChatTool
            v-else-if="isToolUIPart(part)"
            :text="getToolText(part)"
            :icon="getToolIcon(part)"
            :streaming="isToolStreaming(part, streaming)"
            :error="part.state === 'output-error'"
          />
        </template>

        <template #footer>
          <B24ChatPrompt
            ref="promptRef"
            v-model="input"
            v-model:queue="queue"
            :status="status"
            :placeholder="status === 'submitted' || status === 'streaming' ? 'Добавьте вопрос в очередь…' : 'Спросите о Bitrix24 UI…'"
            variant="outline"
            size="sm"
            autofocus
            :rows="2"
            :maxlength="maxPromptLength"
            :disabled="dictating"
            :b24ui="{
              root: '',
              body: '*:p-0! *:rounded-none! *:text-base!'
            }"
            @submit="onSubmit"
            @send="onSend"
          >
            <template #footer>
              <p role="status" class="flex-1 text-xs text-dimmed">
                {{ dictationMessage || 'Ответы формирует AI по документации и могут содержать ошибки.' }}
              </p>

              <B24Tooltip
                v-if="dictationAvailable"
                :text="dictating ? 'Остановить диктовку' : 'Диктовать. Браузер может передать речь своему сервису распознавания.'"
              >
                <B24Button
                  type="button"
                  size="sm"
                  color="air-tertiary"
                  :icon="dictating ? 'i-bx24-outline-stop-l' : 'i-bx24-outline-microphone-on'"
                  :aria-label="dictating ? 'Остановить диктовку' : 'Диктовать'"
                  :disabled="busy || dictationStopping"
                  class="shrink-0 pointer-coarse:min-h-11 pointer-coarse:min-w-11"
                  @click="toggleDictation"
                />
              </B24Tooltip>

              <B24ChatPromptSubmit
                size="sm"
                :status="status"
                :disabled="dictating || !input.trim()"
                @stop="stop()"
                @reload="regenerate()"
              />
            </template>
          </B24ChatPrompt>
        </template>
      </B24ChatMessages>
    </B24Theme>
  </B24Sidebar>
</template>
