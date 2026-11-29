<script setup lang="ts">
import type { TimelineItem } from '@bxshefby/b24ui-nuxt'

const items = [{
  date: '15 марта 2025',
  title: 'Старт проекта',
  subtitle: 'Инициация проекта',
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
  value: 'development',
  slot: 'development' as const,
  developers: [
    {
      src: 'https://github.com/bitrix-tools.png',
      loading: 'lazy' as const
    }, {
      src: 'https://github.com/bitrix24.png',
      loading: 'lazy' as const
    }
  ]
}, {
  date: '5 апреля 2025',
  title: 'Тестирование и развёртывание',
  description: 'Тестирование и оптимизация производительности. Приложение выложено в продакшн.',
  icon: 'i-bx24-button-info-black',
  value: 'deployment'
}] satisfies TimelineItem[]
</script>

<template>
  <B24Timeline :items="items" :default-value="2" class="w-[384px]">
    <template #development-title="{ item }">
      <div class="flex items-center gap-1">
        <span>{{ item.title }}</span>

        <B24AvatarGroup size="2xs">
          <B24Avatar v-for="(developer, index) of item.developers" :key="index" v-bind="developer" />
        </B24AvatarGroup>
      </div>
    </template>
  </B24Timeline>
</template>
