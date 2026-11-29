<script setup lang="ts">
/**
 * Пример на странице компонента: HTML рисуется на сервере (поиск по странице, якоря, SEO),
 * а гидратация и JS-чанк тела (ComponentCodeBody) — только когда пример подъезжает к
 * экрану (Nuxt delayed hydration), иначе все примеры страницы гидратируются сразу.
 * Свойства и слоты — как у ComponentCodeBody.
 */
defineOptions({ inheritAttrs: false })
</script>

<template>
  <LazyComponentCodeBody
    v-bind="($attrs as any)"
    :hydrate-on-visible="{ rootMargin: '300px' }"
  >
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps || {}" />
    </template>
  </LazyComponentCodeBody>
</template>
