<script setup lang="ts">
import type { TimelineItem } from '@bxshefby/b24ui-nuxt'

const items: TimelineItem[] = [{
  date: '15 марта 2025',
  title: 'Старт проекта',
  description: 'Запустили проект и согласовали работу команды. Определили вехи проекта и распределили ресурсы.',
  icon: 'i-bx24-main-rocket',
  value: 'kickoff'
}, {
  date: '22 марта 2025',
  title: 'Этап проектирования',
  description: 'Исследование пользователей и дизайн-воркшопы. Созданы вайрфреймы и прототипы для тестирования.',
  icon: 'i-bx24-main-sign',
  value: 'design'
}, {
  date: '29 марта 2025',
  title: 'Спринт разработки',
  description: 'Разработка фронтенда и бэкенда. Реализованы основные функции и интеграции с API.',
  icon: 'i-bx24-outline-more-m',
  value: 'development'
}, {
  date: '5 апреля 2025',
  title: 'Тестирование и развёртывание',
  description: 'Тестирование и оптимизация производительности. Приложение выложено в продакшн.',
  icon: 'i-bx24-button-info-black',
  value: 'deployment'
}]

const active = ref(0)

// Примечание: только для демонстрации, в реальном проекте так делать не стоит.
onMounted(() => {
  setInterval(() => {
    active.value = (active.value + 1) % items.length
  }, 2000)
})
</script>

<template>
  <B24Timeline v-model="active" :items="items" class="w-[384px]" />
</template>
