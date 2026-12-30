<script setup lang="ts">
import { ref } from 'vue'
import type { FilterSnapshot } from '@bxshefby/b24ui-nuxt'

const defaults: FilterSnapshot = { applied: { logic: 'and', conditions: [] }, visibleFields: [], summary: { tokens: [] } }
const current = ref(defaults)
const other = ref(defaults)
</script>

<template>
  <div class="w-full min-w-0 space-y-3">
    <p>Заказы · {{ current.search || 'все' }}</p>
    <B24FilterPanel :model-value="current" :defaults="defaults" :fields="[]" @apply="current = $event" />
    <p>Поставщики · {{ other.search || 'все' }}</p>
    <B24FilterPanel :model-value="other" :defaults="defaults" :fields="[]" @apply="other = $event" />
  </div>
</template>
