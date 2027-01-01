<script setup lang="ts">
import { cellSelectionFeature } from '@tanstack/vue-table'

const data = [
  { name: 'Заявки', june: 12, july: 18 },
  { name: 'Сделки', june: 4, july: 7 }
]
const columns = [
  { accessorKey: 'name', header: 'Показатель' },
  { accessorKey: 'june', header: 'Июнь' },
  { accessorKey: 'july', header: 'Июль' }
]
const features = { cellSelectionFeature }
const table = useTemplateRef('table')
</script>

<template>
  <div class="w-full">
    <B24Table ref="table" :data="data" :columns="columns" :features="features" />
    <p class="px-4 py-3 text-sm text-description">
      Выбрано ячеек: {{ table?.tableApi?.getSelectedCellCount() ?? 0 }}
    </p>
  </div>
</template>
