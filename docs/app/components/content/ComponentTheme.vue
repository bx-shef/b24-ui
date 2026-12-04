<script setup lang="ts">
/**
 * Раздел страницы компонента: HTML рисуется на сервере (поиск по странице, якоря, SEO),
 * гидратация и JS-чанк тела (ComponentThemeBody) — когда раздел подъезжает к экрану.
 * Свойства — как у ComponentThemeBody.
 */
defineOptions({ inheritAttrs: false })
</script>

<template>
  <LazyComponentThemeBody
    v-bind="($attrs as any)"
    :hydrate-on-visible="{ rootMargin: '300px' }"
  />
</template>
