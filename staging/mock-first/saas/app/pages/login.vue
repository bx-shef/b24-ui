<script setup lang="ts">
useSeoMeta({ title: 'Вход · Маршрут', robots: 'noindex, follow' })
</script>

<template>
  <B24Container class="grid gap-4 py-8 text-(--ui-color-base-0)">
    <h1 class="text-3xl font-bold">Вход в демо</h1>
    <DemoAccountForm label="Проверить вход" />
  </B24Container>
</template>
