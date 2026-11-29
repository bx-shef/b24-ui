<script setup lang="ts">
const route = useRoute()
const canonical = computed(() => new URL(route.path, 'https://landing.templates.bx-shef.by').href)
useHead(() => ({ link: [{ rel: 'canonical', href: canonical.value }] }))
useSeoMeta({ ogUrl: () => canonical.value })
useColorMode()
</script>

<template>
  <B24App>
    <header class="brandbar">
      <a href="/" class="brandname">Форма дерева</a>
      <a href="https://www.bitrix24.ru/features/crm/sites/">Сайты и магазины в Битрикс24 ↗</a>
    </header>
    <NuxtPage />
    <footer class="sitefoot">
      <span>Столярная студия · Демонстрационный пример</span
      ><a href="https://saas.templates.bx-shef.by/">Другой пример: Маршрут →</a>
    </footer>
  </B24App>
</template>
