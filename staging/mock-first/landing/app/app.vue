<script setup lang="ts">
const route = useRoute()
const canonical = computed(() => new URL(route.path, 'https://landing.templates.bx-shef.by').href)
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
const links = computed(() =>
  route.path === '/offers'
    ? [
        { label: 'Цены', to: { path: route.path, query: route.query, hash: '#prices' } },
        { label: 'Подбор', to: { path: route.path, query: route.query, hash: '#selection' } },
        { label: 'Условия акции', to: { path: route.path, query: route.query, hash: '#conditions' } }
      ]
    : [
        { label: 'Акция на монтаж', to: '/offers' },
        { label: 'Проект', to: '#project' },
        { label: 'Этапы', to: '#benefits' },
        { label: 'Запросить замер', to: '#request' }
      ]
)
</script>
<template>
  <B24App>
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
        </nav></template
      >
    </B24Footer>
  </B24App>
</template>
