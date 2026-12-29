<script setup lang="ts">
import { computed, ref } from 'vue'
import type { FilterSnapshot } from '@bxshefby/b24ui-nuxt'

const defaults: FilterSnapshot = { applied: { logic: 'and', conditions: [] }, visibleFields: [], summary: { tokens: [] } }
const current = ref(defaults)
const names = ['Кофе', 'Чай', 'Какао']
const matches = computed(() => names.filter(name => name.toLowerCase().includes(current.value.search?.toLowerCase() ?? '')))
</script>

<template>
  <div class="w-full min-w-0 space-y-3">
    <B24FilterPanel :model-value="current" :defaults="defaults" :fields="[]" @apply="current = $event" />
    <p v-if="!matches.length">Ничего не найдено</p>
    <ul v-else class="flex flex-wrap gap-2">
      <li v-for="name in matches" :key="name" class="rounded-lg bg-elevated p-3">{{ name }}</li>
    </ul>
  </div>
</template>
