<script setup lang="ts">
const { screen, isBitrixMobile } = useDevice()
const mobile = computed(() => screen.value.isMobile || isBitrixMobile.value)
const primary = { key: 'primary', label: 'Проверить задачи', color: 'air-primary' as const }
const secondary = { key: 'secondary', label: 'Позже', color: 'air-tertiary-no-accent' as const }
const actions = computed(() => mobile.value ? [primary, secondary] : [secondary, primary])
</script>

<template>
  <B24PromoModal
    title="Итоги встречи готовы"
    subtitle="Осталось проверить задачи"
    description="Помощник собрал договорённости и предложил ответственных. Проверьте список перед отправкой команде."
    :actions="actions"
  >
    <B24Button label="Показать итоги встречи" color="air-primary" />
  </B24PromoModal>
</template>
