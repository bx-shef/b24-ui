<script setup lang="ts">
import type { ListboxItem } from '@bxshefby/b24ui-nuxt'

const items: ListboxItem[] = [
  { label: 'Франция', icon: 'i-bx24-main-location-1', value: 'FR' },
  { label: 'Германия', icon: 'i-bx24-main-location-1', value: 'DE' },
  { label: 'Италия', icon: 'i-bx24-main-location-1', value: 'IT' },
  { label: 'Испания', icon: 'i-bx24-main-location-1', value: 'ES' },
  { label: 'Нидерланды', icon: 'i-bx24-main-location-1', value: 'NL' },
  { label: 'Польша', icon: 'i-bx24-main-location-1', value: 'PL' }
]

const value = ref<ListboxItem>(items[2]!)
</script>

<template>
  <B24Listbox
    v-model="value"
    :items="items"
    class="w-full"
  />
</template>
