<script setup lang="ts">
import { ref } from 'vue'

const value = ref(5)
</script>

<template>
  <B24InputNumber v-model="value" aria-label="Вес">
    <template #leading>
      Вес
    </template>
    <template #trailing>
      кг
    </template>

    <template #decrement>
      <B24Button size="md" rounded aria-label="Уменьшить" icon="i-bx24-actions-arrow-to-the-left" />
    </template>

    <template #increment>
      <B24Button size="md" rounded aria-label="Увеличить" icon="i-bx24-actions-arrow-to-the-right" />
    </template>
  </B24InputNumber>
</template>
