<script setup lang="ts">
import { useClipboard } from '@vueuse/core'
import CopyIcon from '@bitrix24/b24icons-vue/outline/CopyIcon'
import CheckLIcon from '@bitrix24/b24icons-vue/outline/CheckLIcon'
import RobotIcon from '@bitrix24/b24icons-vue/solid/RobotIcon'

const { enabled: chatEnabled, open: chatOpen } = useChat()

// Адрес MCP-сервера сайта и конфиг для Cursor / Claude (см. страницу «MCP-сервер»)
const MCP_URL = 'https://b24-ui.bx-shef.by/mcp/'
const config = JSON.stringify({ mcpServers: { 'b24-ui': { type: 'http', url: MCP_URL } } }, null, 2)
const { copy, copied } = useClipboard({ source: config, copiedDuring: 2000 })
</script>

<template>
  <B24Container class="px-[22px] lg:px-8 py-8 sm:py-12">
    <div class="mb-6 sm:mb-8 sm:text-center">
      <h2 class="mb-2 text-3xl sm:text-4xl font-bold text-label">
        Работает с AI
      </h2>
      <p class="mb-0 text-description text-(length:--ui-font-size-lg)">
        Спросите сайт или подключите документацию к своему ассистенту.
      </p>
    </div>

    <div class="grid gap-4 sm:gap-6 lg:grid-cols-3">
      <B24Card variant="outline-alt" class="h-full">
        <div class="flex h-full flex-col gap-3">
          <RobotIcon class="size-8 text-(--tai-accent)" aria-hidden="true" />
          <h3 class="mb-0 text-xl font-semibold text-label">
            Спросить AI
          </h3>
          <p class="mb-0 text-description">
            Чат отвечает по документации Bitrix24 UI и подсказывает, какой компонент взять.
          </p>
          <div class="mt-auto">
            <B24Button v-if="chatEnabled" label="Спросить AI" :icon="RobotIcon" color="air-primary-copilot" @click="chatOpen = true" />
            <B24Button v-else label="Подробнее об AI" to="/docs/getting-started/ai/mcp/" color="air-secondary" />
          </div>
        </div>
      </B24Card>

      <B24Card variant="outline-alt" class="h-full">
        <div class="flex h-full flex-col gap-3">
          <h3 class="mb-0 text-xl font-semibold text-label">
            MCP для Claude и Cursor
          </h3>
          <p class="mb-0 text-description">
            Ассистент сам ищет компоненты, читает примеры и находит иконки. Адрес сервера:
            <code class="break-all">{{ MCP_URL }}</code>
          </p>
          <div class="mt-auto flex flex-wrap gap-2">
            <B24Button
              :label="copied ? 'Конфиг скопирован' : 'Скопировать конфиг'"
              :icon="copied ? CheckLIcon : CopyIcon"
              color="air-primary"
              aria-live="polite"
              @click="copy(config)"
            />
            <B24Button label="Как подключить" to="/docs/getting-started/ai/mcp/" color="air-tertiary" />
          </div>
        </div>
      </B24Card>

      <B24Card variant="outline-alt" class="h-full">
        <div class="flex h-full flex-col gap-3">
          <h3 class="mb-0 text-xl font-semibold text-label">
            llms.txt
          </h3>
          <p class="mb-0 text-description">
            Вся документация одним файлом для языковых моделей: подключите её к ассистенту ссылкой.
          </p>
          <div class="mt-auto flex flex-wrap gap-2">
            <B24Button label="Открыть llms.txt" to="/llms.txt" target="_blank" color="air-secondary" />
            <B24Button label="О llms.txt" to="/docs/getting-started/ai/llms-txt/" color="air-tertiary" />
          </div>
        </div>
      </B24Card>
    </div>
  </B24Container>
</template>
