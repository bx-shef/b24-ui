<script setup lang="ts">
import type { TimelineItem } from '@bxshefby/b24ui-nuxt'

const items: TimelineItem[] = [{
  date: '15 марта 2025',
  title: 'Старт проекта',
  icon: 'i-bx24-main-rocket',
  value: 'kickoff'
}, {
  date: '22 марта 2025',
  title: 'Этап проектирования',
  icon: 'i-bx24-main-sign',
  value: 'design'
}, {
  date: '29 марта 2025',
  title: 'Спринт разработки',
  icon: 'i-bx24-outline-more-m',
  value: 'development'
}, {
  date: '5 апреля 2025',
  title: 'Тестирование и развёртывание',
  icon: 'i-bx24-button-info-black',
  value: 'deployment'
}]
</script>

<template>
  <B24Timeline
    :items="items"
    :default-value="2"
    :b24ui="{ item: 'even:flex-row-reverse even:-translate-x-[calc(100%-2rem)] rtl:even:translate-x-[calc(100%-2rem)] even:text-end' }"
    class="translate-x-[calc(50%-1rem)] rtl:-translate-x-[calc(50%-1rem)]"
  />
</template>
