<script setup lang="ts">
import type { ContentNavigationItem } from '@nuxt/content'
import { withTrailingSlash, joinURL } from 'ufo' // withoutTrailingSlash
import { kebabCase } from 'scule'
import { useColorMode } from '#b24ui/composables/color-mode/useColorMode'
import { resolveIcon } from '@bxshefby/b24ui-nuxt/utils'

// const isDev = import.meta.dev

const route = useRoute()
const { framework } = useFrameworks()
const pageUrl = route.path
const config = useRuntimeConfig()

definePageMeta({
  layout: 'docs'
})

// Чат «Спросить AI»: кнопка «Объяснить с AI» есть, только когда чат включён на сервере
const { enabled: chatEnabled, open: chatOpen, ask } = useChat()
const { track } = useAnalytics()

const { data: page } = await useAsyncData(kebabCase(pageUrl), () => queryCollection('docs').where('extension', '=', 'md').path(pageUrl).first())
if (!page.value) {
  throw createError({ status: 404, statusText: 'Страница не найдена', fatal: true })
}

// Update the framework if the page has different one
watch(page, () => {
  if (page.value?.framework && page.value?.framework !== framework.value) {
    framework.value = page.value?.framework as string
  }
}, { immediate: true })

const navigation = inject<Ref<ContentNavigationItem[]>>('navigation')

const { findSurround, findBreadcrumb } = useNavigation(navigation!)

const breadcrumb = computed(() => findBreadcrumb(page.value?.path as string))
const surround = computed(() => findSurround(page.value?.path as string))

if (!import.meta.prerender) {
  // Redirect to the correct framework version if the page is not the current framework
  watch(framework, () => {
    const route = useRoute()
    const pagePath = withTrailingSlash(page.value?.path)
    if (pagePath === route.path && page.value?.framework && page.value?.framework !== framework.value) {
      /** @memo this path */
      if (route.path.endsWith(`/${page.value?.framework}/`)) {
        navigateTo(`${route.path.split('/').slice(0, -2).join('/')}/${framework.value}/`)
      } else {
        navigateTo(`/docs/getting-started/`)
      }
    }
  })
}

const title = page.value?.seo?.title ? page.value.seo.title : page.value?.navigation?.title ? page.value.navigation.title : page.value?.title
const prefix = page.value?.path.includes('components/') ? 'Компонент ' : page.value?.path.includes('composables/') ? 'Композабл ' : ''
const suffix = ''
const description = page.value?.seo?.description ? page.value.seo.description : page.value?.description

const titleSuffix = `${suffix}- Bitrix24 UI${page.value?.framework === 'vue' ? ' для Vue' : ''}`

useSeoMeta({
  titleTemplate: `${prefix}%s ${titleSuffix}`,
  title,
  ogTitle: `${prefix}${title} ${titleSuffix}`,
  description,
  ogDescription: description
})

const path = computed(() => pageUrl.replace(/\/$/, ''))

if (import.meta.server) {
  prerenderRoutes([joinURL(`${config.public.baseUrl}/raw`, `${path.value}.md`)])

  useSchemaOrg([
    defineArticle({
      '@type': 'TechArticle',
      'headline': `${prefix}${title} ${suffix}`.trim(),
      'description': description
    }),
    defineBreadcrumb({
      itemListElement: breadcrumb.value?.map(item => ({
        name: item.label,
        item: item.to ? String(item.to) : undefined
      })) || []
    })
  ])
}

// @memo we use redirect in `docs/modules/md-rewrite.ts`
// @memo But at GitHub Pages we use /raw
useCanonical(computed(() => `/raw${path.value}.md`))

const communityLinks = computed(() => [
  {
    icon: 'i-bx24-outline-design',
    label: 'Редактировать страницу',
    to: `${config.public.gitUrl}/edit/main/docs/content/${page?.value?.stem}.md`,
    target: '_blank'
  },
  {
    icon: 'i-bx24-outline-favorite',
    label: 'Поставить звезду на GitHub',
    to: config.public.gitUrl,
    target: '_blank'
  }
])

const colorMode = useColorMode()
const isDark = computed(() => {
  return colorMode.value === 'dark'
})
const isMounted = ref(false)
/*
 * #294: before hydration the card has no context class and inherits the theme of `<html>`
 * (color-mode sets it before paint). A forced `light` here left the card white with
 * dark-theme code highlighting until hydration finished — on heavy component pages, never.
 */
const cardColorContext = computed(() => {
  if (import.meta.server || !isMounted.value) {
    return undefined
  }
  return isDark.value ? 'dark' : 'light'
})

onMounted(() => {
  isMounted.value = true
})

function makeExplain() {
  track('AI Chat Opened', { source: 'explain' })
  ask('Прочитай эту страницу документации и коротко перескажи её. Я хочу задать по ней вопросы.')
}
</script>

<template>
  <B24Page
    v-if="page"
    :b24ui="{
      root: 'lg:gap-2.5 lg:py-3',
      center: `flex flex-col lg:gap-4 ${chatOpen ? 'lg:col-span-10' : ''}`,
      right: `order-first lg:order-last lg:top-[0px] ${chatOpen ? 'lg:hidden' : 'lg:col-span-2'}`
    }"
  >
    <PageHeader>
      <template #title>
        {{ page.title }}

        <B24Badge
          v-if="page.navigation?.badge"
          :label="page.navigation?.badge"
          size="lg"
          class="align-middle"
        />
      </template>

      <template #description>
        <MDC
          v-if="page.description"
          :value="page.description"
          unwrap="p"
          :cache-key="`${kebabCase(pageUrl)}-description`"
        />
      </template>
      <template #head-links>
        <!-- Только в браузере: включён ли чат, страница узнаёт у сервера после загрузки, а на тяжёлой
             странице (DateTimePicker) шапка гидрируется позже ответа — кнопка расходилась с HTML (#303). -->
        <ClientOnly>
          <B24Button
            v-if="chatEnabled"
            icon="i-bx24-outline-ai-stars"
            label="Объяснить с AI"
            color="air-selection"
            size="sm"
            @click="makeExplain"
          />
        </ClientOnly>

        <PageHeaderLinks />

        <B24DropdownMenu
          class="hidden sm:flex"
          :items="communityLinks"
          :content="{ side: 'bottom', align: 'end', sideOffset: 4 }"
        >
          <B24Button size="sm" icon="i-bx24-outline-more-m" color="air-secondary-accent" aria-label="Дополнительные ссылки" />
        </B24DropdownMenu>
      </template>
      <template #links>
        <B24Button
          v-for="link in page.links"
          :key="link.label"
          :target="link.to?.startsWith('http') ? '_blank' : undefined"
          v-bind="link"
          :icon="resolveIcon(link?.iconName)"
          size="md"
          :b24ui="{ baseLine: 'gap-1.5' }"
        >
          <template v-if="link.avatar" #leading>
            <B24Avatar v-bind="link.avatar" loading="lazy" size="2xs" :alt="`Аватар: ${link.label}`" :b24ui="{ image: 'w-4.5 h-3' }" />
          </template>
        </B24Button>
      </template>
    </PageHeader>

    <B24PageBody class="mt-0">
      <B24Card
        v-if="page"
        as="main"
        :class="cardColorContext"
        :b24ui="{
          root: 'rounded-none lg:rounded-(--ui-border-radius-md)',
          body: 'p-3'
        }"
      >
        <ContentRenderer v-if="page.body" :value="page" />

        <B24Separator v-if="surround?.filter(Boolean).length" class="my-4" />

        <LazyB24ContentSurround :surround="(surround as any)" :b24ui="{ linkDescription: 'text-(--ui-color-base-3)' }" hydrate-on-visible />

        <B24Separator class="my-4" />

        <LazyPageFeedback hydrate-on-visible />
      </B24Card>
    </B24PageBody>

    <template v-if="page?.body?.toc?.links?.length && !chatOpen" #right>
      <B24ContentToc
        :links="page.body.toc.links"
        class="sticky top-(--b24ui-header-height) px-3 py-3 pb-0 lg:p-4 lg:top-(--b24ui-header-height) scrollbar-thin scrollbar-transparent bg-(--ui-color-accent-soft-element-violet)/60 dark:bg-(--ui-color-copilot-bg-content-3)/40 lg:bg-transparent dark:lg:bg-transparent backdrop-blur-md lg:ms-0 overflow-y-auto max-h-[calc(100vh-var(--b24ui-header-height))] lg:col-span-2 order-first lg:order-last z-2"
      />
    </template>
  </B24Page>
</template>
