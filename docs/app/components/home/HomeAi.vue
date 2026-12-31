<script setup lang="ts">
import { useClipboard } from '@vueuse/core'
import { AI_SOURCES, VIBECODING_PATH } from '../../../shared/vibecoding'

// Три пути «Для AI» (bx-shef/b24-ui#193): вопрос в чате сайта, подключение агента (MCP + навыки),
// создание приложения (/vibecoding/). Чат и сценарий создания — разные действия.
const { enabled: chatEnabled, open: chatOpen } = useChat()

// Конфиг MCP для Cursor и VS Code — по странице «MCP-сервер»
const MCP_URL = AI_SOURCES.uiMcp
const config = JSON.stringify({ mcpServers: { 'b24-ui': { type: 'http', url: MCP_URL } } }, null, 2)
const { copy, copied } = useClipboard({ source: config, copiedDuring: 2000 })
</script>

<template>
  <B24Container id="ai" class="px-[22px] lg:px-8 py-8 sm:py-12">
    <div class="mb-6 sm:mb-8 sm:text-center">
      <h2 class="mb-2 text-3xl sm:text-4xl font-bold text-label">
        Для AI
      </h2>
      <p class="mb-0 text-description text-(length:--ui-font-size-lg)">
        Задайте вопрос по документации, подключите документацию к своему агенту или соберите приложение с AI.
      </p>
    </div>

    <div class="grid gap-4 sm:gap-6 lg:grid-cols-3">
      <B24Card variant="outline-alt" class="h-full" data-ai-path="ask">
        <div class="flex h-full flex-col gap-3">
          <B24Icon name="i-bx24-solid-robot" class="size-8 text-(--tai-accent)" aria-hidden="true" />
          <h3 class="mb-0 text-xl font-semibold text-label">
            Задать вопрос
          </h3>
          <p class="mb-0 text-description">
            Чат сайта отвечает по документации Bitrix24 UI и JS SDK: какой компонент взять, какие у него пропсы, как вызвать метод.
          </p>
          <div class="mt-auto">
            <ClientOnly>
              <B24Button
                v-if="chatEnabled"
                label="Спросить AI"
                icon="i-bx24-solid-robot"
                color="air-primary-copilot"
                data-action="ask-ai"
                @click="chatOpen = true"
              />
              <B24Button v-else label="Документация для AI" to="/docs/getting-started/ai/mcp/" color="air-secondary" />
              <template #fallback>
                <B24Button label="Документация для AI" to="/docs/getting-started/ai/mcp/" color="air-secondary" />
              </template>
            </ClientOnly>
          </div>
        </div>
      </B24Card>

      <B24Card variant="outline-alt" class="h-full" data-ai-path="agent">
        <div class="flex h-full flex-col gap-3">
          <B24Icon name="i-bx24-outline-developer-resources" class="size-8 text-(--tai-accent)" aria-hidden="true" />
          <h3 class="mb-0 text-xl font-semibold text-label">
            Подключить агент
          </h3>
          <p class="mb-0 text-description">
            MCP-сервер и навык для Claude Code, Cursor и VS Code: агент сам ищет компоненты, примеры и иконки. Адрес сервера:
            <code class="break-all">{{ MCP_URL }}</code>
          </p>
          <div class="mt-auto flex flex-wrap gap-2">
            <B24Button
              :label="copied ? 'Конфиг скопирован' : 'Скопировать конфиг'"
              :icon="copied ? 'i-bx24-outline-check-l' : 'i-bx24-outline-copy'"
              color="air-secondary"
              aria-live="polite"
              @click="copy(config)"
            />
            <B24Button label="MCP-сервер" to="/docs/getting-started/ai/mcp/" color="air-tertiary" />
            <B24Button label="Навыки" to="/docs/getting-started/ai/skills/" color="air-tertiary" />
            <B24Button label="UX-аудит с агентом" to="/docs/getting-started/ai/ux-audit/" color="air-tertiary" />
          </div>
        </div>
      </B24Card>

      <B24Card variant="outline-alt" class="h-full" data-ai-path="create">
        <div class="flex h-full flex-col gap-3">
          <B24Icon name="i-bx24-outline-ai-stars" class="size-8 text-(--tai-accent)" aria-hidden="true" />
          <h3 class="mb-0 text-xl font-semibold text-label">
            Создать приложение
          </h3>
          <p class="mb-0 text-description">
            Шаблон Nuxt или Vue, стартовый промпт для агента и безопасное подключение портала через JS SDK.
          </p>
          <div class="mt-auto">
            <B24Button label="Создать приложение с AI" :to="VIBECODING_PATH" icon="i-bx24-outline-ai-stars" color="air-primary" />
          </div>
        </div>
      </B24Card>
    </div>

    <p class="mt-6 mb-0 text-sm text-description sm:text-center" data-llms>
      Для своего ассистента:
      <a href="/llms.txt" target="_blank" class="text-(--tai-accent) underline-offset-2 hover:underline">llms.txt</a> — индекс документации,
      <a href="/llms-full.txt" target="_blank" class="text-(--tai-accent) underline-offset-2 hover:underline">llms-full.txt</a> — полный текст.
      <NuxtLink to="/docs/getting-started/ai/llms-txt/" class="text-(--tai-accent) underline-offset-2 hover:underline">
        Какой выбрать
      </NuxtLink>
    </p>
  </B24Container>
</template>
