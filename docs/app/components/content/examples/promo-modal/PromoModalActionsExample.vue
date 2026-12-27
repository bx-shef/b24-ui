<script setup lang="ts">
const toast = useToast()
const { screen, isBitrixMobile } = useDevice()
const mobile = computed(() => screen.value.isMobile || isBitrixMobile.value)
const primary = { key: 'primary', label: 'Включить', color: 'air-primary' as const, onClick: () => toast.add({ title: 'Напоминания включены' }) }
const secondary = { key: 'secondary', label: 'Позже', color: 'air-tertiary-no-accent' as const, onClick: () => toast.add({ title: 'Напомним завтра' }) }
const actions = computed(() => mobile.value ? [primary, secondary] : [secondary, primary])
</script>

<template>
  <B24PromoModal
    title="Включить напоминания?"
    description="Мы напомним о встрече за 15 минут."
    :actions="actions"
  >
    <B24Button label="Настроить напоминания" />
  </B24PromoModal>
</template>
