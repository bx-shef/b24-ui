<script setup lang="ts">
import { mapContentNavigation } from '@bxshefby/b24ui-nuxt/utils/content'

const route = useRoute()
const { data: page } = await useAsyncData(
  () => 'guide-' + route.path,
  () => queryCollection('guide').path(route.path).first()
)
if (!page.value) throw createError({ statusCode: 404, statusMessage: 'Article not found' })

const { data: entries } = await useAsyncData('guide-index', () =>
  queryCollection('guide').select('path', 'title', 'description').all()
)
const { data: surround } = await useAsyncData(
  () => 'surround-' + route.path,
  () => queryCollectionItemSurroundings('guide', route.path)
)
const navigation = computed(() =>
  mapContentNavigation(entries.value ?? []).map(({ label, to }) => ({ label, to }))
)
const searchLinks = computed(() =>
  (entries.value ?? []).map((item) => ({
    label: item.title,
    to: item.path,
    description: item.description
  }))
)

useSeoMeta({
  title: () => page.value?.title,
  ogTitle: () => page.value?.title,
  ogDescription: () => page.value?.description,
  description: () => page.value?.description
})
</script>

<template>
  <B24Container
    v-if="page"
    class="grid gap-6 py-8 text-(--ui-color-base-0) lg:grid-cols-[12rem_minmax(0,1fr)_12rem] items-start"
  >
    <div class="grid gap-4">
      <B24ContentSearchButton label="Поиск по статьям" :collapsed="false" :kbds="[]" />
      <B24ContentSearch :links="searchLinks" title="Поиск по статьям" placeholder="Название статьи" />
      <B24PageAside
        ><B24NavigationMenu :items="navigation" orientation="vertical" aria-label="Статьи"
      /></B24PageAside>
      <details class="lg:hidden">
        <summary>Разделы справочника</summary>
        <B24NavigationMenu :items="navigation" orientation="vertical" aria-label="Статьи" />
      </details>
    </div>
    <B24PageBody as="article" class="min-w-0 grid gap-4 mt-0">
      <h1 class="text-3xl font-bold">
        {{ page.title }}
      </h1>

      <ContentRenderer :value="page" class="grid gap-3" />
      <B24ContentSurround v-if="surround" :surround="surround" />
      <a :href="'/api/raw/' + route.params.slug?.[0]" class="underline">Исходный Markdown</a>
    </B24PageBody>
    <aside aria-label="Содержание статьи">
      <B24ContentToc
        v-if="page.body.toc?.links.length"
        :links="page.body.toc.links"
        title="Содержание"
      />
    </aside>
  </B24Container>
</template>
