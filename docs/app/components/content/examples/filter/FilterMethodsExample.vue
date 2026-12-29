<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import type { FilterSnapshot } from '@bxshefby/b24ui-nuxt'

const defaults: FilterSnapshot = { applied: { logic: 'and', conditions: [] }, visibleFields: [], summary: { tokens: [] } }
const current = ref(defaults)
const panel = useTemplateRef('panel')
function find() {
  const api = panel.value
  if (api?.setValues({ ...defaults, search: 'Кофе' })) api.apply()
}
</script>

<template>
  <div class="w-full min-w-0 space-y-3">
    <B24FilterPanel ref="panel" :model-value="current" :defaults="defaults" :fields="[]" @apply="current = $event" />
    <div class="flex flex-wrap gap-2">
      <B24Button label="Открыть" @click="panel?.open()" />
      <B24Button label="Найти кофе" @click="find" />
      <B24Button label="Сбросить" @click="panel?.reset()" />
    </div>
    <p>Применено {{ current.search || '—' }}</p>
  </div>
</template>
