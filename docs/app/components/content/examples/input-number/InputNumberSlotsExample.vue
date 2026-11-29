<script setup lang="ts">
import { ref } from 'vue'

const value = ref(5)
</script>

<template>
  <B24InputNumber v-model="value">
    <template #decrement>
      <B24Button size="md" rounded icon="i-bx24-actions-arrow-to-the-left" />
    </template>

    <template #increment>
      <B24Button size="md" rounded icon="i-bx24-actions-arrow-to-the-right" />
    </template>
  </B24InputNumber>
</template>
