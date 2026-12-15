<script setup lang="ts">
import { useClipboard } from '@vueuse/core'
import { resolveIcon } from '@bxshefby/b24ui-nuxt/utils'

type HeroLink = {
  label: string
  to?: string
  class?: string
  color?: any
  iconName?: string
}

const props = defineProps<{
  title: string
  description: string
  command: string
  links?: HeroLink[]
}>()

const { copy, copied } = useClipboard({ source: props.command, copiedDuring: 2000 })

// «Спросить AI» — вопрос по документации в чате сайта; «Создать приложение с AI» — ссылка из index.yml
// на /vibecoding/. Это разные действия (bx-shef/b24-ui#193), не объединять.
const { enabled: chatEnabled, open: chatOpen } = useChat()

function iconOf(name?: string) {
  return name?.startsWith('i-') ? name : resolveIcon(name)
}
</script>

<template>
  <B24Container class="px-[22px] lg:px-8 pt-10 sm:pt-16 lg:pt-20 pb-8 sm:pb-12 relative flex flex-col items-center justify-center gap-5 text-center">
    <!-- eslint-disable-next-line better-tailwindcss/no-unknown-classes -->
    <div class="home-mark" aria-hidden="true">
      <Cornflower class="size-16 sm:size-20" />
    </div>

    <h1 class="vsk-gradient-text relative text-5xl sm:text-8xl font-bold mb-0">
      {{ title }}
    </h1>

    <p class="max-w-3xl mb-0 text-pretty text-(length:--ui-font-size-xl) sm:text-2xl leading-(--ui-font-line-height-lg) text-label">
      {{ description }}
    </p>

    <div class="flex flex-col items-center gap-3 w-full max-w-3xl mt-2">
      <div class="flex w-full items-center justify-between gap-2 rounded-(--ui-border-radius-md) border border-(--ui-color-divider-accent) bg-(--ui-color-design-outline-bg-alt) py-1.5 pl-4 pr-1.5">
        <code class="min-w-0 flex-1 overflow-x-auto whitespace-nowrap text-left font-mono text-sm sm:text-base text-label">
          <span class="select-none text-description">$ </span>{{ command }}
        </code>
        <B24Button
          :label="copied ? 'Скопировано' : 'Скопировать'"
          :icon="copied ? 'i-bx24-outline-check-l' : 'i-bx24-outline-copy'"
          color="air-secondary-no-accent"
          size="sm"
          aria-live="polite"
          @click="copy(command)"
        />
      </div>
    </div>

    <div class="vsk-hero-actions mt-2 flex flex-wrap items-center justify-center gap-4">
      <B24Button
        v-for="link of links"
        :key="link.label + link.to"
        v-bind="link"
        size="md"
        :icon="iconOf(link?.iconName)"
      />
      <ClientOnly>
        <B24Button
          v-if="chatEnabled"
          label="Спросить AI"
          icon="i-bx24-solid-robot"
          color="air-secondary-accent-2"
          size="md"
          data-action="ask-ai"
          @click="chatOpen = true"
        />
      </ClientOnly>
    </div>
  </B24Container>
</template>

<style scoped>
.home-mark {
  animation: home-float 6s ease-in-out infinite;
}

.home-mark :deep(.vsk-mark) {
  animation: home-spin 40s linear infinite;
}

@keyframes home-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}

@keyframes home-spin {
  to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
  .home-mark,
  .home-mark :deep(.vsk-mark) {
    animation: none;
  }
}
</style>
