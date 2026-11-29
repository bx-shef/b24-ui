<script setup lang="ts">
const searchTerm = ref('F')
const items = ref([
  { label: 'Франция', icon: 'i-bx24-main-location-1', value: 'FR' },
  { label: 'Германия', icon: 'i-bx24-main-location-1', value: 'DE' },
  { label: 'Италия', icon: 'i-bx24-main-location-1', value: 'IT' },
  { label: 'Испания', icon: 'i-bx24-main-location-1', value: 'ES' },
  { label: 'Нидерланды', icon: 'i-bx24-main-location-1', value: 'NL' },
  { label: 'Польша', icon: 'i-bx24-main-location-1', value: 'PL' }
])
const value = ref()
</script>

<template>
  <B24Listbox v-model="value" v-model:search-term="searchTerm" filter :items="items" class="w-full" />
</template>
