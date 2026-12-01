<script setup lang="ts">
import { ru } from '@bxshefby/b24ui-nuxt/locale'
const route = useRoute()
const canonical = computed(() => new URL(route.path, 'https://docs.templates.bx-shef.by').href)
useHead(() => ({ link: [{ rel: 'canonical', href: canonical.value }] }))
useSeoMeta({ ogUrl: () => canonical.value })
useColorMode()
const open = ref(false)
watch(
  () => route.fullPath,
  () => {
    open.value = false
  }
)
const { data: entries } = await useGuideIndex()
const { open: searchOpen } = useContentSearch()
watch(searchOpen, (value) => {
  if (value) trackAction('docs_search')
})
const searchLinks = computed(() =>
  (entries.value ?? []).map((item) => ({
    label: item.title,
    to: item.path,
    description: item.description
  }))
)

const links = [
  { label: 'Открытие смены', to: '/guide/start' },
  { label: 'Поставка', to: '/guide/content' },
  { label: 'Передача смены', to: '/guide/handover' }
]
</script>
<template>
  <B24App :locale="ru">
    <B24Header v-model:open="open">
      <template #left><NuxtLink to="/" class="font-bold text-lg">Смена</NuxtLink></template>
      <B24ContentSearchButton
        class="hidden lg:inline-flex"
        label="Поиск по статьям"
        :collapsed="false"
      />
      <template #right
        ><B24ContentSearchButton
          class="lg:hidden"
          label="Поиск по статьям"
          collapsed /><B24ColorModeButton
      /></template>
      <template #body
        ><B24NavigationMenu
          :items="links"
          orientation="vertical"
          aria-label="Разделы"
          @click="open = false"
      /></template>
    </B24Header>
    <B24ContentSearch :links="searchLinks" title="Поиск по статьям" placeholder="Название статьи" />
    <NuxtPage />
    <B24Separator />
    <B24Footer>
      <template #left><span>Смена · Кофейня</span></template>
      <template #right
        ><nav aria-label="Ресурсы" class="flex flex-wrap items-center gap-3">
          <B24Link to="https://www.bitrix24.ru/features/company/knowledge-base/"
            >База знаний Битрикс24</B24Link
          >
          <B24Link to="https://landing.templates.bx-shef.by/">Другой пример: Форма дерева</B24Link>
          <B24Link to="https://github.com/bx-shef/b24-ui-template-docs">GitHub</B24Link>
        </nav>
        <TemplateTools
      /></template>
    </B24Footer>
  </B24App>
</template>
