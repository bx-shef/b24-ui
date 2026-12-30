<script setup lang="ts">
import type { UIMessage } from 'ai'
import { computed, onBeforeUnmount, ref } from 'vue'
import { Markdown } from '@comark/vue'
import security from '@comark/vue/plugins/security'

type Message = UIMessage<unknown, { code: string, extra: unknown }>

const plugins = [security({
  allowedTags: ['p', 'strong', 'em', 'code', 'table', 'thead', 'tbody', 'tr', 'th', 'td'],
  tagFallback: () => ' [вложение скрыто] '
})]

function sourceLink(value: string) {
  try {
    const url = new URL(value)
    if (url.origin === 'https://b24-ui.bx-shef.by' && /^\/docs\/(?:[a-z0-9-]+\/)*$/.test(url.pathname) && !url.username && !url.password) return url.href
  } catch {
    return undefined
  }
}

const chunks = [
  'За июнь закрыто **18',
  ' сделок**. Рост за месяц составил **50 %**.\n\n',
  '| Месяц | Сделки |\n| --- | --- |\n| Май | 12 |',
  '\n| Июнь | 18 |'
]
const count = ref(chunks.length)
const running = ref(false)
const plain = ref(false)
const complete = computed(() => count.value === chunks.length)
let timer: ReturnType<typeof setInterval>

function stop() {
  clearInterval(timer)
  running.value = false
}

function toggle() {
  if (running.value) return stop()
  if (complete.value) count.value = 1
  running.value = true
  timer = setInterval(() => {
    count.value++
    if (complete.value) stop()
  }, 1500)
}
onBeforeUnmount(stop)

const question: Message = {
  id: 'question', role: 'user',
  parts: [{ type: 'text', text: 'Сравни сделки за май и июнь.' }]
}
const messages = computed<Message[]>(() => {
  const parts: Message['parts'] = [{
    type: 'text',
    text: chunks.slice(0, count.value).join(''),
    state: complete.value ? 'done' : 'streaming'
  }]
  if (complete.value) {
    parts.push(
      { type: 'data-code', data: 'const growth = (18 / 12 - 1) * 100' },
      { type: 'source-url', sourceId: 'docs', title: 'Документация ChatMessage', url: 'https://b24-ui.bx-shef.by/docs/components/chat-message/' },
      { type: 'source-url', sourceId: 'external', url: 'https://example.org/' },
      { type: 'data-extra', data: { internal: 'hidden' } }
    )
  }
  return [question, { id: 'summary', role: 'assistant', parts }]
})
</script>

<template>
  <div class="grid min-w-0 w-full max-w-lg gap-3 text-sm">
    <B24ChatMessages
      :messages="messages"
      :status="running ? 'streaming' : 'ready'"
      :should-scroll-to-bottom="false"
      :auto-scroll="false"
      :assistant="{ b24ui: { content: 'grid min-w-0 gap-3 wrap-anywhere' } }"
    >
      <template #part="{ part, message, streaming }">
        <template v-if="part.type === 'text' && typeof part.text === 'string'">
          <span v-if="message.role !== 'assistant' || plain" class="whitespace-pre-wrap">{{ part.text }}</span>
          <Suspense v-else>
            <Markdown
              :value="part.text"
              :streaming="streaming && part.state === 'streaming'"
              :options="{ registerDefaultPlugins: false }"
              :plugins="plugins"
              class="grid min-w-0 gap-2 overflow-x-auto [&_table]:w-full [&_th]:text-start [&_td]:border-b [&_td]:border-default [&_td]:py-1"
            />
            <template #fallback>{{ part.text }}</template>
          </Suspense>
        </template>
        <B24CopyBlock v-else-if="part.type === 'data-code' && typeof part.data === 'string'" :text="part.data" filename="growth.js" :streaming="streaming" />
        <template v-else-if="part.type === 'source-url'">
          <a v-if="sourceLink(part.url)" :href="sourceLink(part.url)" target="_blank" rel="noopener noreferrer" class="underline">
            {{ part.title || 'Источник' }}
          </a>
          <span v-else class="text-description">Ссылка на внешний источник скрыта</span>
        </template>
        <span v-else class="text-description">Формат части не поддерживается</span>
      </template>
    </B24ChatMessages>

    <div class="flex flex-wrap gap-2">
      <B24Button
        :label="running ? 'Остановить' : complete ? 'Повторить' : 'Продолжить'"
        color="air-primary"
        class="min-h-11"
        @click="toggle"
      />
      <B24Button
        :label="plain ? 'Показать Markdown' : 'Показать текст'"
        color="air-secondary-no-accent"
        class="min-h-11"
        @click="plain = !plain"
      />
    </div>
    <span class="sr-only" role="status">{{ running ? 'Ответ поступает' : complete ? 'Ответ получен' : 'Ответ остановлен' }}</span>
  </div>
</template>
