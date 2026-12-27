<script setup lang="ts">
const { screen, isBitrixMobile } = useDevice()
const mobile = computed(() => screen.value.isMobile || isBitrixMobile.value)
const primary = { key: 'primary', label: 'Посмотреть резюме', color: 'air-primary' as const }
const secondary = { key: 'secondary', label: 'Позже', color: 'air-tertiary-no-accent' as const }
const actions = computed(() => mobile.value ? [primary, secondary] : [secondary, primary])
</script>

<template>
  <B24PromoModal
    title="Звонок завершён"
    subtitle="Помощник подготовил резюме"
    description="Проверьте договорённости перед сохранением в карточке клиента."
    :actions="actions"
  >
    <B24Button label="Посмотреть анимацию василька" color="air-primary" />
  </B24PromoModal>
</template>
