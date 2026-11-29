<script setup lang="ts">
const route = useRoute()
const canonical = computed(() => new URL(route.path, 'https://docs.templates.bx-shef.by').href)
useHead(() => ({ link: [{ rel: 'canonical', href: canonical.value }] }))
useSeoMeta({ ogUrl: () => canonical.value })
useColorMode()
</script>

<template>
  <B24App>
    <header class="brandbar">
      <a href="/" class="brandname">Смена</a>
      <a href="https://www.bitrix24.ru/features/company/knowledge-base/">База знаний в Битрикс24 ↗</a>
    </header>
    <NuxtPage />
    <footer class="sitefoot">
      <span>Кофейня · Демонстрационный пример</span
      ><a href="https://landing.templates.bx-shef.by/">Другой пример: Форма дерева →</a>
    </footer>
  </B24App>
</template>
