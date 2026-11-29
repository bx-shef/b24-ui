<script setup lang="ts">
import type { CheckboxGroupItem } from '@bxshefby/b24ui-nuxt'

const items: CheckboxGroupItem[] = [
  { label: 'Системная', value: 'system', icon: 'i-bx24-outline-theme', class: 'w-24' },
  { label: 'Светлая', value: 'light', icon: 'i-bx24-outline-sun', class: 'w-24' },
  { label: 'Тёмная', value: 'dark', icon: 'i-bx24-outline-moon', class: 'w-24' }
]
</script>

<template>
  <B24CheckboxGroup
    :items="items"
    :default-value="['system']"
    indicator="hidden"
    orientation="horizontal"
    variant="table"
  />
</template>
