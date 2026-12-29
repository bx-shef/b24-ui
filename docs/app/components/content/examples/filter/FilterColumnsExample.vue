<script setup lang="ts">
import { computed, ref } from 'vue'
import type { FieldKey, FieldSchema } from '@bxshefby/b24ui-nuxt'

const rights = { filterable: true, displayable: true, sortable: false, editable: false }
const field: FieldSchema = {
  key: 'order.title', name: 'TITLE', title: 'Название', type: 'string',
  multiple: false, operators: ['contains', '='], capabilities: rights, permissions: rights
}
const fields: FieldSchema[] = [
  { ...field, required: true },
  { ...field, key: 'order.city', name: 'CITY', title: 'Город' }
]
const keys = ref<FieldKey[]>([field.key])
const columns = computed(() => keys.value.flatMap((key) => {
  const item = fields.find(candidate => candidate.key === key)
  return item ? [{ accessorKey: item.name, header: item.title }] : []
}))
const rows = [{ TITLE: 'Кофе', CITY: 'Минск' }, { TITLE: 'Чай', CITY: 'Брест' }]
</script>

<template>
  <div class="w-full min-w-0 space-y-3">
    <B24FieldCatalogDialog v-model="keys" mode="columns" reorderable :fields="fields">
      <B24Button label="Настроить столбцы" />
    </B24FieldCatalogDialog>
    <B24Table :columns="columns" :data="rows" />
  </div>
</template>
