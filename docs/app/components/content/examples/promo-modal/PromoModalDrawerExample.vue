<script setup lang="ts">
const handleOnly = ref(true)
</script>

<template>
  <div class="flex h-full flex-col items-center justify-center gap-4">
    <B24Switch v-model="handleOnly" label="Тянуть только за ручку" />

    <B24PromoModal
      title="Список обновлён"
      description="Потяните вниз за текст или за ручку."
      :drawer="{ handleOnly, overlayBlur: 'off' }"
      :actions="[{ label: 'Готово', color: 'air-primary' }]"
    >
      <B24Button label="Открыть шторку" />
    </B24PromoModal>
  </div>
</template>
