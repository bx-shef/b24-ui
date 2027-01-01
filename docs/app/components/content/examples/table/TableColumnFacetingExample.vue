<script setup lang="ts">
import { columnFacetingFeature, createFacetedRowModel, createFacetedUniqueValues } from '@tanstack/vue-table'

const data = [
  { name: 'Настроить форму', status: 'В работе' },
  { name: 'Сверить отчёт', status: 'Готово' },
  { name: 'Заполнить карточку', status: 'В работе' }
]
const columns = [
  { accessorKey: 'name', header: 'Задача' },
  { accessorKey: 'status', header: 'Статус', filterFn: 'equals' as const }
]
const features = {
  columnFacetingFeature,
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues()
}
const table = useTemplateRef('table')
const status = computed(() => table.value?.tableApi?.getColumn('status'))
const filter = computed(() => (status.value?.getFilterValue() as string | undefined) ?? 'all')
const options = computed(() => [
  { label: 'Все статусы', value: 'all' },
  ...Array.from(status.value?.getFacetedUniqueValues() ?? [], ([value, count]) => ({
    label: `${value} (${count})`,
    value: String(value)
  }))
])
</script>

<template>
  <div class="w-full">
    <div class="px-4 py-3">
      <B24Select
        :model-value="filter"
        :items="options"
        aria-label="Статус задачи"
        @update:model-value="status?.setFilterValue($event === 'all' ? undefined : $event)"
      />
    </div>
    <B24Table ref="table" :data="data" :columns="columns" :features="features" />
  </div>
</template>
