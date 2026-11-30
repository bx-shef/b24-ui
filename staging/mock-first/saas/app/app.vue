<script setup lang="ts">
const route = useRoute()
const canonical = computed(() => new URL(route.path, 'https://saas.templates.bx-shef.by').href)
useHead(() => ({ link: [{ rel: 'canonical', href: canonical.value }] }))
useSeoMeta({ ogUrl: () => canonical.value })
useColorMode()

const links = [
  { to: '/pricing', label: 'Тарифы' },
  { to: '/docs', label: 'Документация' },
  { to: '/blog', label: 'Блог' },
  { to: '/changelog', label: 'История изменений' },
  { to: '/login', label: 'Вход' },
  { to: '/signup', label: 'Регистрация' }
]
</script>

<template>
  <B24App>
    <header class="brandbar">
      <a href="/" class="brandname">Маршрут</a>
      <a href="https://www.bitrix24.ru/features/tasks/flow/">Потоки задач в Битрикс24 ↗</a>
    </header>
    <B24Container class="py-4">
      <nav aria-label="Разделы" class="flex flex-wrap gap-2">
        <B24Button v-for="link in links" :key="link.to" v-bind="link" />
      </nav>
    </B24Container>
    <NuxtPage />
    <footer class="sitefoot">
      <span>Выездной сервис · Демонстрационный пример</span
      ><a href="https://chat.templates.bx-shef.by/">Другой пример: Стол сервиса →</a>
    </footer>
  </B24App>
</template>
