<script setup lang="ts">
import { computed, ref } from 'vue'
import type { FieldSchema, FilterSnapshot } from '@bxshefby/b24ui-nuxt'

const rights = { filterable: true, displayable: true, sortable: false, editable: false }
const quantity: FieldSchema = {
  key: 'order.quantity', name: 'quantity', title: 'Количество от', type: 'integer',
  multiple: false, operators: ['>='], validation: { min: 0 }, capabilities: rights, permissions: rights
}
const fields = [quantity]
const defaults: FilterSnapshot = {
  applied: { logic: 'and', conditions: [] }, visibleFields: [quantity.key], summary: { tokens: [] }
}
const current = ref(defaults)
const orders = [
  { title: 'Кофе', quantity: 3 },
  { title: 'Чай зелёный', quantity: 2 },
  { title: 'Чай чёрный', quantity: 5 }
]
const columns = [{ accessorKey: 'title', header: 'Название' }, { accessorKey: 'quantity', header: 'Количество' }]
const rows = computed(() => {
  const text = current.value.search?.trim().toLowerCase() ?? ''
  return orders.filter(row => row.title.toLowerCase().includes(text)
    && current.value.applied.conditions.every(condition =>
      'field' in condition && condition.field === quantity.key && condition.operator === '>='
      && typeof condition.value === 'number' && row.quantity >= condition.value))
})
</script>

<template>
  <div class="w-full min-w-0 space-y-3">
    <B24FilterPanel :model-value="current" :defaults="defaults" :fields="fields" @apply="current = $event">
      <template #field="{ field, condition, update, invalid }">
        <B24FilterField :field="field" :model-value="condition" @update:model-value="update" @invalid="invalid" />
      </template>
    </B24FilterPanel>
    <p role="status">
      Найдено заказов — {{ rows.length }}
    </p>
    <B24Table :data="rows" :columns="columns" />
  </div>
</template>
