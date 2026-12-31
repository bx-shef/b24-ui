<script setup lang="ts">
import FilterWorkspace from '../../../../../../playgrounds/nuxt/app/pages/filter-source.vue'

defineOptions({ inheritAttrs: false })
defineProps<{ hideHeading?: boolean }>()
</script>

<template>
  <div class="w-full min-w-0 px-2 pb-4">
    <FilterWorkspace embedded :hide-heading="hideHeading" />
  </div>
</template>
