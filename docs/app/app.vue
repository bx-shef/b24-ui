<script setup lang="ts">
import type { ContentNavigationItem } from '@nuxt/content'
import type { ToasterProps } from '@bxshefby/b24ui-nuxt'
import { ru } from '@bxshefby/b24ui-nuxt/locale'
import { useElementSize } from '@vueuse/core'
import { consentScript } from './utils/yandex-metrika'

const route = useRoute()
const appConfig = useAppConfig()
const { style, link } = useTheme()
const runtimeConfig = useRuntimeConfig()
const base = runtimeConfig.app.baseURL.replace(/\/$/, '')
// Баннер cookie — в HTML, а не из плагина после гидратации (#193); счётчик запускает плагин yandex-metrika
const consent = consentScript(runtimeConfig.public.yandexMetrikaId, base)

const { enabled: chatEnabled, open: chatOpen } = useChat()
const { width: contentWidth } = useElementSize(useTemplateRef('site-content'))
// Панель чата (AI SDK и её интерфейс) монтируется при первом открытии: обычный просмотр документации
// не скачивает её код. Состояние «открыто» хранится, поэтому оставленная открытой панель монтируется при загрузке.
const chatSeen = ref(false)
watch(chatOpen, (value) => {
  if (value) chatSeen.value = true
}, { immediate: true })

useChatShortcut()

const { data: navigation } = await useFetch<ContentNavigationItem[]>('/api/navigation.json')

useHead({
  meta: [
    { name: 'viewport', content: 'width=device-width, initial-scale=1' }
  ],
  link: [
    ...link.value,
    { rel: 'icon', type: 'image/svg+xml', href: `${base}/favicon.svg` },
    { rel: 'icon', type: 'image/png', sizes: '32x32', href: `${base}/favicon-32.png` },
    { rel: 'apple-touch-icon', href: `${base}/apple-touch-icon.png` }
  ],
  script: consent ? [consent] : [],
  style
})

if (import.meta.server) {
  useSeoMeta({
    ogSiteName: 'Bitrix24 UI',
    ogType: 'website',
    ogLocale: 'ru_RU',
    twitterCard: 'summary_large_image'
  })

  useSchemaOrg([
    defineWebSite({
      name: useSiteConfig().name
    })
  ])
}

const { rootNavigation, navigationByFramework } = useNavigation(navigation)
provide('navigation', rootNavigation)
</script>

<template>
  <B24App :locale="ru" :toaster="appConfig.toaster as ToasterProps">
    <NuxtLoadingIndicator color="var(--ui-color-design-filled-warning-bg)" :height="3" />

    <SkipLink />

    <div class="flex">
      <div
        ref="site-content"
        class="flex-1 min-w-0"
        :class="[
          route.path.startsWith('/docs/') && 'root'
          // @memo this for docus
          // 'transition-[margin-right] duration-200 ease-linear will-change-[margin-right]'
          // { 'docus-sub-header': subNavigationMode === 'header' }
          // !!! move to attr and add quotes :style={ marginRight: shouldPushContent ? `${assistantPanelWidth}px` : '0' } !!
        ]"
      >
        <template v-if="!route.path.startsWith('/examples')">
          <Banner />
          <Header :available-width="contentWidth" />
        </template>

        <div id="main-content" tabindex="-1" class="vsk-main-target">
          <NuxtLayout>
            <NuxtPage />
          </NuxtLayout>
        </div>

        <template v-if="!route.path.startsWith('/examples')">
          <LazyFooter hydrate-on-visible />
        </template>
      </div>

      <template v-if="!route.path.startsWith('/examples')">
        <ClientOnly>
          <LazyChat v-if="chatEnabled && chatSeen" />

          <Search :navigation="navigationByFramework" />
        </ClientOnly>
      </template>
    </div>

    <!-- Оверлеи из превью примеров: base-mode — токены библиотеки, а не «Василька» (bx-shef/b24-ui#57) -->
    <div id="vsk-preview-portal" class="base-mode" />
  </B24App>
</template>

<style>
/* Safelist (do not remove): air-custom-bg [&>div]:*:my-0 [&>div]:*:w-full w-64 w-48 h-176 h-64 !px-0 !py-0 !pt-0 !pb-0 !p-0 p-0! !justify-start !justify-end !min-h-96 h-136 !min-h-98 h-140 max-h-[341px] max-w-[1000px] scrollbar-thin */

@media (min-width: 1024px) {
  .root {
    --b24ui-header-height: 112px;
  }
}
</style>
