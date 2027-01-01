<script setup lang="ts">
import { columnOrderingFeature } from '@tanstack/vue-table'

const data = [{ name: 'Заявки', june: 12, july: 18 }, { name: 'Сделки', june: 4, july: 7 }]
const columns = [
  { accessorKey: 'name', header: 'Показатель' },
  { accessorKey: 'june', header: 'Июнь' },
  { accessorKey: 'july', header: 'Июль' }
]
const features = { columnOrderingFeature }
const order = ref(['name', 'june', 'july'])

function swapMonths() {
  const [name, first, second] = order.value
  if (name && first && second) order.value = [name, second, first]
}
</script>

<template>
  <div class="w-full">
    <div class="px-4 py-3">
      <B24Button color="air-secondary-no-accent" label="Поменять месяцы местами" @click="swapMonths" />
    </div>
    <B24Table v-model:column-order="order" :data="data" :columns="columns" :features="features" />
  </div>
</template>
