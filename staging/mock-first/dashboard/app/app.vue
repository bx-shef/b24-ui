<script setup lang="ts">
const route = useRoute()
const canonical = computed(() => new URL(route.path, 'https://dashboard.templates.bx-shef.by').href)
useHead(() => ({ link: [{ rel: 'canonical', href: canonical.value }] }))
useSeoMeta({ ogUrl: () => canonical.value })
useColorMode()
</script>

<template>
  <B24App>
    <header class="brandbar">
      <a href="/" class="brandname">Лавка заказов</a>
      <a href="https://www.bitrix24.ru/features/crm/shop/">Интернет-магазин в Битрикс24 ↗</a>
    </header>
    <NuxtPage />
    <footer class="sitefoot">
      <span>Торговля · Демонстрационный пример</span
      ><a href="https://dashboard-vue.templates.bx-shef.by/">Другой пример: Контур мебели →</a>
    </footer>
  </B24App>
</template>
