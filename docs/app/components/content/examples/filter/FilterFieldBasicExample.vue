<script setup lang="ts">
import { ref } from 'vue'
import type { FieldSchema, FilterCondition } from '@bxshefby/b24ui-nuxt'

const rights = { filterable: true, displayable: true, sortable: false, editable: false }
const field: FieldSchema = {
  key: 'order.title', name: 'TITLE', title: 'Название', type: 'string',
  multiple: false, operators: ['contains', '='], capabilities: rights, permissions: rights
}
const value = ref<FilterCondition>()
</script>

<template>
  <div class="w-full min-w-0 space-y-3">
    <B24FilterField v-model="value" :field="field" />
    <pre class="overflow-auto">{{ value }}</pre>
  </div>
</template>
