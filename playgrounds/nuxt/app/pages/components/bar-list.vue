<script setup lang="ts">
import theme from '#build/b24ui/bar-list'

const sizes = Object.keys(theme.variants.size)
const colors = Object.keys(theme.variants.color)
const items = [
  { label: 'Анна Иванова', value: 12 },
  { label: 'Борис Петров', value: 8 },
  { label: 'Вера Сидорова', value: 3 }
]
</script>

<template>
  <div class="grid max-w-md gap-6">
    <B24BarList :items="items" unit="сделок" />
    <B24BarList v-for="size in sizes" :key="size" :size="size as any" :items="items" />
    <B24BarList v-for="color in colors" :key="color" :color="color as any" :items="items" />
  </div>
</template>
