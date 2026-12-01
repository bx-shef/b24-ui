# Раскладка чата

Интерфейсы чата с AI: поток сообщений, рассуждения, вызовы инструментов, интеграция с Vercel AI SDK.

## Когда использовать

- Чат-бот с AI, помощник оператора
- Поддержка клиентов
- Любой диалог с потоковыми ответами

## Подготовка

```bash
pnpm add ai @ai-sdk/vue @nuxtjs/mdc
```

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  modules: ['@bxshefby/b24ui-nuxt', '@nuxtjs/mdc']
})
```

> `MDC` из `@nuxtjs/mdc` отрисовывает ответы как Markdown. Bitrix24 UI поставляет стилизованные prose-компоненты, поэтому ответ оформляется сам.

### Серверный эндпоинт

Примеры — для AI SDK v7 (`instructions`, `toUIMessageStream`).

```ts [server/api/chat.post.ts]
import { streamText, convertToModelMessages, toUIMessageStream, createUIMessageStreamResponse } from 'ai'

export default defineEventHandler(async (event) => {
  const { messages } = await readBody(event)

  const result = streamText({
    model: 'anthropic/claude-sonnet-5.5',
    instructions: 'Ты — вежливый помощник менеджера мебельной мастерской.',
    messages: await convertToModelMessages(messages)
  })

  const stream = toUIMessageStream({ stream: result.stream })
  return createUIMessageStreamResponse({ stream })
})
```

Ключ провайдера — только в переменных окружения сервера, не в клиентском коде.

## Дерево компонентов

```
B24DashboardPanel
├── #header → B24DashboardNavbar
├── #body → B24Container → B24ChatMessages
│                          ├── #part → B24ChatReasoning, B24ChatTool, MDC
│                          └── #indicator (загрузка)
└── #footer → B24Container → B24ChatPrompt
                             └── B24ChatPromptSubmit
```

## Чат на всю страницу

```vue [pages/chat/[id].vue]
<script setup lang="ts">
import { isReasoningUIPart, isTextUIPart, isToolUIPart, getToolName } from 'ai'
import { useChat } from '@ai-sdk/vue'
import { isPartStreaming, isToolStreaming } from '@bxshefby/b24ui-nuxt/utils/ai'

definePageMeta({ layout: 'dashboard' })

const input = ref('')

const { messages, status, error, sendMessage, stop, regenerate } = useChat({
  onError(error) {
    console.error(error)
  }
})

function onSubmit() {
  if (!input.value.trim()) return
  sendMessage({ text: input.value })
  input.value = ''
}
</script>

<template>
  <B24DashboardPanel>
    <template #header>
      <B24DashboardNavbar title="Чат" />
    </template>

    <template #body>
      <B24Container>
        <B24ChatMessages :messages="messages" :status="status">
          <template #part="{ part, index, message, streaming }">
            <B24ChatReasoning
              v-if="isReasoningUIPart(part)"
              :text="part.text"
              :streaming="isPartStreaming(part, streaming)"
            >
              <MDC :value="part.text" :cache-key="`reasoning-${message.id}-${index}`" class="*:first:mt-0 *:last:mb-0" />
            </B24ChatReasoning>

            <B24ChatTool
              v-else-if="isToolUIPart(part)"
              :text="getToolName(part)"
              :streaming="isToolStreaming(part, streaming)"
              :error="part.state === 'output-error'"
            />

            <MDC
              v-else-if="isTextUIPart(part) && message.role === 'assistant'"
              :value="part.text"
              :cache-key="`${message.id}-${index}`"
              class="*:first:mt-0 *:last:mb-0"
            />
          </template>
        </B24ChatMessages>
      </B24Container>
    </template>

    <template #footer>
      <B24Container class="pb-4 sm:pb-6">
        <B24ChatPrompt v-model="input" :error="error" @submit="onSubmit">
          <B24ChatPromptSubmit :status="status" @stop="stop()" @reload="regenerate()" />
        </B24ChatPrompt>
      </B24Container>
    </template>
  </B24DashboardPanel>
</template>
```

Часть, которую слот `#part` не отрисовал (текст пользователя выше), выводится по умолчанию. Сообщение целиком — слот `#content`.

## Ключевые компоненты

- `B24ChatMessages` — прокручиваемый список с автопрокруткой. Пропсы: `messages`, `status`. Слоты: `#part` (каждая часть), `#content` (сообщение целиком), `#actions`, `#indicator`.
- `B24ChatMessage` — отдельное сообщение. Пропсы: `message`, `side` (`'left'`/`'right'`).
- `B24ChatReasoning` — сворачиваемый блок рассуждений: открыт во время потока, закрывается сам. Состояние — `isPartStreaming(part, streaming)` из `@bxshefby/b24ui-nuxt/utils/ai`.
- `B24ChatTool` — статус вызова инструмента (`isToolStreaming(part, streaming)`), варианты `inline` (по умолчанию) и `card`.
- `B24ChatShimmer` — мерцающий текст «думаю…» для индикатора.
- `B24ChatAttachment` — вложение сообщения (файл, картинка).
- `B24ChatPrompt` — поле ввода чата поверх `B24Textarea` с `error` и `submitOnEnter`.
- `B24ChatPromptSubmit` — кнопка отправки, сама переключается между «отправить», «стоп» и «повторить» по `status`.
- `B24ChatPalette` — обёртка чата внутри оверлея.

## Чат в модальном окне

```vue
<B24Modal v-model:open="isOpen">
  <template #content>
    <B24ChatPalette>
      <B24ChatMessages :messages="messages" :status="status" />

      <template #prompt>
        <B24ChatPrompt v-model="input" @submit="onSubmit">
          <B24ChatPromptSubmit :status="status" />
        </B24ChatPrompt>
      </template>
    </B24ChatPalette>
  </template>
</B24Modal>
```

## Список бесед

Вместе с [раскладкой дашборда](dashboard.md) — интерфейс в духе ChatGPT:

```vue [layouts/dashboard.vue]
<template>
  <B24DashboardGroup>
    <B24DashboardSidebar collapsible resizable>
      <template #header>
        <B24Button icon="i-bx24-outline-plus-l" label="Новый чат" color="air-primary" block />
      </template>

      <template #default="{ collapsed }">
        <B24NavigationMenu :collapsed="collapsed" :items="conversations" orientation="vertical" />
      </template>
    </B24DashboardSidebar>

    <slot />
  </B24DashboardGroup>
</template>
```

Готовые проекты на этой раскладке — в каталоге шаблонов: MCP `b24-ui-list-templates` (подробности — `b24-ui-get-template`) или ресурс `resource://bitrix24-ui/templates`. Названия шаблонов берите оттуда, не по памяти.
