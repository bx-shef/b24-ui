<script setup lang="ts">
definePageMeta({ layout: 'auth' })
useSeoMeta({
  title: 'Вход · Маршрут',
  ogTitle: 'Вход в демо · Маршрут',
  ogDescription: 'Демонстрационная форма выездного сервиса',
  ogImageAlt: 'Вход в демо',
  robots: 'noindex, follow'
})
</script>

<template>
  <div class="grid gap-4">
    <h1 class="text-3xl font-bold">Вход в демо</h1>
    <DemoAccountForm label="Проверить вход" />
    <B24Link to="/signup">Создать демо-аккаунт</B24Link>
  </div>
</template>
