<script setup lang="ts">
const items = ref([
  { label: 'Франция', icon: 'i-bx24-main-location-1', value: 'FR' },
  { label: 'Германия', icon: 'i-bx24-main-location-1', value: 'DE' },
  { label: 'Италия', icon: 'i-bx24-main-location-1', value: 'IT' },
  { label: 'Испания', icon: 'i-bx24-main-location-1', value: 'ES' }
])
const value = ref('FR')
</script>

<template>
  <B24Listbox
    v-model="value"
    selected-icon="i-bx24-outline-fire"
    value-key="value"
    :items="items"
    class="w-full"
  />
</template>
