<script setup lang="ts">
import { ref } from 'vue'
import type { FieldSchema } from '@bxshefby/b24ui-nuxt'
import { createFilterSnapshot } from '@bxshefby/b24ui-nuxt/utils'

const rights = { filterable: true, displayable: true, sortable: false, editable: false }
const field: FieldSchema = {
  key: 'order.title', name: 'TITLE', title: 'Название', type: 'string',
  multiple: false, operators: ['contains', '='], capabilities: rights, permissions: rights
}
const fields = [field]
const json = `{
  "visibleFields": ["order.title"],
  "applied": { "logic": "and", "conditions": [
    { "field": "order.title", "operator": "contains", "value": "Кофе" }
  ] }
}`
const defaults = createFilterSnapshot(json, fields)
const current = ref(defaults)
</script>

<template>
  <div class="w-full min-w-0 space-y-3">
    <B24FilterPanel :model-value="current" :defaults="defaults" :fields="fields" @apply="current = $event">
      <template #field="{ field: schema, condition, update, invalid }">
        <B24FilterField :field="schema" :model-value="condition" @update:model-value="update" @invalid="invalid" />
      </template>
    </B24FilterPanel>
    <pre class="overflow-auto">{{ current.applied }}</pre>
  </div>
</template>
