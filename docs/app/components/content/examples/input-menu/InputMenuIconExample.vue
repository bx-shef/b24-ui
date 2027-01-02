<script setup lang="ts">
const items = ref(['Настройки CRM', 'Реквизиты моей компании', 'Права доступа'])
const value = ref('Реквизиты моей компании')
</script>

<template>
  <B24InputMenu
    v-model="value"
    :items="items"
  />
</template>
