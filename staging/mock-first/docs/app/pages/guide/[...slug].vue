<script setup lang="ts">
import { mapContentNavigation } from '@bxshefby/b24ui-nuxt/utils/content'

const route = useRoute()
const { data: page } = await useAsyncData(
  () => 'guide-' + route.path,
  () => queryCollection('guide').path(route.path).first()
)
if (!page.value) throw createError({ statusCode: 404, statusMessage: 'Article not found' })

const { data: entries } = await useGuideIndex()
const { data: surround } = await useAsyncData(
  () => 'surround-' + route.path,
  () => queryCollectionItemSurroundings('guide', route.path, { fields: ['description'] })
)
const navigation = computed(() =>
  mapContentNavigation(entries.value ?? []).map(({ label, to }) => ({ label, to }))
)
useSeoMeta({
  title: () => page.value?.title,
  ogTitle: () => page.value?.title,
  ogDescription: () => page.value?.description,
  description: () => page.value?.description
})
</script>

<template>
  <B24Container v-if="page">
    <B24Page>
      <template #left>
        <div>
          <B24PageAside>
            <B24NavigationMenu :items="navigation" orientation="vertical" aria-label="Статьи" />
          </B24PageAside>
          <details class="lg:hidden py-3">
            <summary>Разделы справочника</summary>
            <B24NavigationMenu :items="navigation" orientation="vertical" aria-label="Статьи" />
          </details>
        </div>
      </template>
      <article>
        <B24PageHeader
          :title="page.title"
          :description="page.description"
          :links="[
            { label: 'Исходный Markdown', to: '/api/raw/' + route.params.slug?.[0], external: true }
          ]"
        />
        <B24PageBody>
          <ContentRenderer :value="page" class="grid gap-3" />
          <B24Separator v-if="surround?.some(Boolean)" />
          <B24ContentSurround v-if="surround" :surround="surround" />
        </B24PageBody>
      </article>
      <template v-if="page.body.toc?.links.length" #right>
        <B24ContentToc :links="page.body.toc.links" title="Содержание" />
      </template>
    </B24Page>
  </B24Container>
</template>
