<script setup lang="ts">
import type { NuxtError } from '#app'
import type { ContentNavigationItem } from '@nuxt/content'
import { ru } from '@bxshefby/b24ui-nuxt/locale'
import { useElementSize } from '@vueuse/core'
import { MCP_PAGE, NOT_FOUND_LINKS, searchEmptyAction } from '~~/shared/usability'

const props = defineProps<{
  error: NuxtError
}>()

const route = useRoute()
const { style, link } = useTheme()

const { data: navigation } = await useFetch<ContentNavigationItem[]>('/api/navigation.json')

useHead({
  meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
  link,
  style
})

useSeoMeta({
  titleTemplate: '%s - Bitrix24 UI',
  title: props.error.status
})

if (import.meta.server) {
  useSeoMeta({
    ogSiteName: 'Bitrix24 UI',
    twitterCard: 'summary_large_image'
  })
}
const { rootNavigation, navigationByFramework } = useNavigation(navigation!)

provide('navigation', rootNavigation)

// Поиск и чат живут в app.vue, а на странице ошибки он не монтируется: поднимаем их здесь
const { open: searchOpen } = useContentSearch()
const { enabled: chatEnabled, open: chatOpen } = useChat()
const { width: contentWidth } = useElementSize(useTemplateRef('site-content'))
const { track } = useAnalytics()
const chatSeen = ref(false)
watch(chatOpen, (value) => {
  if (value) chatSeen.value = true
}, { immediate: true })

useChatShortcut()

const emptyAction = computed(() => searchEmptyAction(chatEnabled.value))

function askAi() {
  track('AI Chat Opened', { source: 'error-page' })
  chatOpen.value = true
}
</script>

<template>
  <B24App :locale="ru">
    <NuxtLoadingIndicator color="var(--ui-color-accent-main-primary)" :height="2" />

    <SkipLink />

    <div class="flex">
      <div ref="site-content" class="flex-1 min-w-0" :class="[route.path.startsWith('/docs/') && 'root']">
        <Header :available-width="contentWidth" />

        <div id="main-content" tabindex="-1" class="vsk-main-target">
          <B24Error :error="error" :b24ui="{ root: 'min-h-[calc(100vh-var(--topbar-height)-var(--topbar-height))]' }">
            <template v-if="error.status === 404 || error.statusCode === 404" #statusMessage>
              Страница не найдена
            </template>
            <template #links>
              <div class="flex flex-col items-center gap-4">
                <div class="flex flex-wrap items-center justify-center gap-2">
                  <B24Button label="На главную" to="/" color="air-primary" />
                  <B24Button
                    v-for="item in NOT_FOUND_LINKS"
                    :key="item.to"
                    :label="item.label"
                    :to="item.to"
                    color="air-secondary-no-accent"
                  />
                </div>
                <div class="flex flex-wrap items-center justify-center gap-2">
                  <B24Button label="Искать по документации" color="air-secondary-no-accent" @click="searchOpen = true" />
                  <B24Button v-if="emptyAction === 'chat'" label="Спросить AI" color="air-selection" @click="askAi" />
                  <B24Button v-else label="Подключить MCP" :to="MCP_PAGE" color="air-selection" />
                </div>
              </div>
            </template>
          </B24Error>
        </div>

        <Footer />
      </div>

      <ClientOnly>
        <LazyChat v-if="chatEnabled && chatSeen" />

        <Search :navigation="navigationByFramework" />
      </ClientOnly>
    </div>
  </B24App>
</template>
