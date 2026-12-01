<script setup lang="ts">
const route = useRoute()
const open = ref(false)
watch(
  () => route.fullPath,
  () => {
    open.value = false
  }
)
const links = [
  { label: 'Документация', to: '/docs' },
  { label: 'Тарифы', to: '/pricing' },
  { label: 'Блог', to: '/blog' },
  { label: 'История изменений', to: '/changelog' }
]
</script>
<template>
  <div>
    <B24Header v-model:open="open">
      <template #left><NuxtLink to="/" class="font-bold text-lg">Маршрут</NuxtLink></template>
      <B24NavigationMenu :items="links" aria-label="Разделы" />
      <template #right
        ><B24ColorModeButton /><B24Button
          class="hidden sm:inline-flex"
          label="Вход"
          to="/login"
          color="air-tertiary-no-accent" /><B24Button
          label="Регистрация"
          to="/signup"
          color="air-primary"
      /></template>
      <template #body
        ><B24NavigationMenu
          :items="links"
          orientation="vertical"
          aria-label="Разделы"
          @click="open = false" /><B24Button label="Вход" to="/login"
      /></template>
    </B24Header>
    <slot />
    <B24Separator />
    <B24Footer>
      <template #left><span>Маршрут · Выездной сервис</span></template>
      <template #right
        ><nav aria-label="Ресурсы" class="flex flex-wrap items-center gap-3">
          <B24Link to="https://www.bitrix24.ru/features/tasks/flow/">Потоки задач Битрикс24</B24Link>
          <B24Link to="https://chat.templates.bx-shef.by/">Другой пример: Стол сервиса</B24Link>
          <B24Link to="https://github.com/bx-shef/b24-ui-template-saas">GitHub</B24Link>
        </nav>
        <TemplateTools
      /></template>
    </B24Footer>
  </div>
</template>
