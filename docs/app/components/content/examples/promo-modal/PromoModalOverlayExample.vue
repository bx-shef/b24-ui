<script setup lang="ts">
const blur = ref(false)
</script>

<template>
  <div class="flex flex-wrap items-center justify-center gap-4">
    <B24Switch v-model="blur" label="Размыть фон" />

    <B24PromoModal
      title="Отчёт готов"
      description="Сравните продажи за эту неделю с предыдущей."
      :modal="{ overlayBlur: blur ? 'on' : 'off', transition: false }"
      :actions="[{ label: 'Понятно', color: 'air-primary' }]"
    >
      <B24Button label="Показать отчёт" />
    </B24PromoModal>
  </div>
</template>
