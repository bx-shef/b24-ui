<script setup lang="ts">
import { ru } from '@bxshefby/b24ui-nuxt/locale'
const route = useRoute()
const pagePath = computed(() => route.name === 'offers' ? '/offers' : route.path.replace(/\/$/, '') || '/')
const canonical = computed(() => new URL(pagePath.value, 'https://landing.templates.bx-shef.by').href)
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
const currentHash = ref('')
onMounted(() => {
  currentHash.value = window.location.hash
})
watch(
  () => route.fullPath,
  () => {
    currentHash.value = route.hash
  }
)

function sectionLink(label: string, hash: string) {
  return {
    label,
    to: { path: route.path, query: route.query, hash },
    exactHash: true,
    active: currentHash.value === hash
  }
}
const links = computed(() =>
  pagePath.value === '/offers'
    ? [
        { label: 'Проекты кухонь', to: '/' },
        sectionLink('Цены', '#prices'),
        sectionLink('Подбор', '#selection'),
        sectionLink('Условия акции', '#conditions')
      ]
    : [
        { label: 'Акция на монтаж', to: '/offers' },
        sectionLink('Проект', '#project'),
        sectionLink('Этапы', '#benefits'),
        sectionLink('Запросить замер', '#request')
      ]
)
</script>
<template>
  <B24App :locale="ru">
    <B24Header v-model:open="open">
      <template #left><NuxtLink to="/" class="font-bold text-lg">Форма дерева</NuxtLink></template>
      <B24NavigationMenu :items="links" aria-label="Разделы" />
      <template #right><B24ColorModeButton /></template>
      <template #body
        ><B24NavigationMenu
          :items="links"
          orientation="vertical"
          aria-label="Разделы"
          @click="open = false"
      /></template>
    </B24Header>
    <NuxtPage />
    <B24Separator />
    <B24Footer>
      <template #left><span>Форма дерева · Столярная студия</span></template>
      <template #right
        ><nav aria-label="Ресурсы" class="flex flex-wrap items-center gap-3">
          <B24Link to="https://www.bitrix24.ru/features/crm/sites/">Сайты и магазины Битрикс24</B24Link>
          <B24Link to="https://saas.templates.bx-shef.by/">Другой пример: Маршрут</B24Link>
          <B24Link to="https://github.com/bx-shef/b24-ui-template-landing">GitHub</B24Link>
        </nav>
        <TemplateTools
      /></template>
    </B24Footer>
  </B24App>
</template>
