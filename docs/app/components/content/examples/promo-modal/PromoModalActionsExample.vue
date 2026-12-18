<script setup lang="ts">
const toast = useToast()
</script>

<template>
  <B24PromoModal
    title="Включить напоминания?"
    description="Мы напомним о встрече за 15 минут."
    :actions="[
      { label: 'Включить', color: 'air-primary', onClick: () => toast.add({ title: 'Напоминания включены' }) },
      { label: 'Позже', color: 'air-tertiary-no-accent', onClick: () => toast.add({ title: 'Напомним завтра' }) }
    ]"
  >
    <B24Button label="Настроить напоминания" />
  </B24PromoModal>
</template>
