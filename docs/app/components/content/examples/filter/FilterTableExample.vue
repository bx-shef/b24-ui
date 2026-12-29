<script setup lang="ts">
import { computed, ref } from 'vue'
import type { FilterSnapshot } from '@bxshefby/b24ui-nuxt'

const defaults: FilterSnapshot = { applied: { logic: 'and', conditions: [] }, visibleFields: [], summary: { tokens: [] } }
const current = ref(defaults)
const orders = [{ title: 'Кофе', quantity: 3 }, { title: 'Чай', quantity: 2 }]
const rows = computed(() => orders.filter(row => row.title.toLowerCase().includes(current.value.search?.toLowerCase() ?? '')))
</script>

<template>
  <div class="w-full min-w-0 space-y-3">
    <B24FilterPanel :model-value="current" :defaults="defaults" :fields="[]" @apply="current = $event" />
    <B24Table :data="rows" />
  </div>
</template>
