<script setup lang="ts">
useColorMode()

const links = [
  { to: '/', label: 'Тарифы' },
  { to: '/docs', label: 'Документация' },
  { to: '/blog', label: 'Блог' },
  { to: '/changelog', label: 'История изменений' },
  { to: '/login', label: 'Вход' },
  { to: '/signup', label: 'Регистрация' }
]
</script>

<template>
  <B24App>
    <B24Container class="py-4">
      <nav aria-label="Разделы" class="flex flex-wrap gap-2">
        <B24Button v-for="link in links" :key="link.to" v-bind="link" />
      </nav>
    </B24Container>
    <NuxtPage />
  </B24App>
</template>
