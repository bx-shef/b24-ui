<script setup lang="ts">
const items = ref(['Настройки CRM', 'Реквизиты моей компании', 'Права доступа'])
const value = ref('Реквизиты моей компании')
</script>

<template>
  <B24SelectMenu
    v-model="value"
    :items="items"
    class="w-48"
  />
</template>
