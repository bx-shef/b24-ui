<script setup lang="ts">
</script>

<template>
  <B24Empty
    icon="i-bx24-outline-product"
    title="Проекты не найдены"
    description="Похоже, вы ещё не добавили ни одного проекта. Создайте первый, чтобы начать."
    :actions="[
      {
        label: 'Создать',
        icon: 'i-bx24-outline-add-product',
        color: 'air-primary'
      },
      {
        label: 'Обновить',
        icon: 'i-bx24-outline-refresh'
      }
    ]"
  />
</template>
