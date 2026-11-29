<script setup lang="ts">
const email = ref('')
</script>

<template>
  <B24FormField
    label="Email"
    help="Мы не передаём ваш email третьим лицам."
    required
  >
    <B24Input
      v-model="email"
      placeholder="Введите ваш email"
      icon="i-bx24-common-service-bitrix24"
    />
  </B24FormField>
</template>
