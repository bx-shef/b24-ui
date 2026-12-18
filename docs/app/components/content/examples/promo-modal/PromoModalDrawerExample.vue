<script setup lang="ts">
const handleOnly = ref(true)
</script>

<template>
  <div class="flex h-full flex-col items-center justify-center gap-4">
    <B24Switch v-model="handleOnly" label="Тянуть только за ручку" />

    <B24PromoModal
      title="Список обновлён"
      description="Потяните вниз за заголовок или за ручку."
      :b24ui="{ title: 'touch-none' }"
      :drawer="{ handleOnly, overlayBlur: 'off' }"
      :actions="[{ label: 'Готово', color: 'air-primary' }]"
    >
      <B24Button label="Открыть шторку" />
    </B24PromoModal>
  </div>
</template>
