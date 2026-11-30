<script setup lang="ts">
import type { UserProps } from '@bxshefby/b24ui-nuxt'

const testimonials: { user: UserProps, quote: string }[] = [{
  user: { name: 'Мария Петрова', description: 'Руководитель отдела продаж', avatar: { src: '/b24ui/avatar/employee.png', loading: 'lazy' as const } },
  quote: 'Сделки, звонки и переписка с клиентом теперь в одной карточке — менеджеры перестали терять договорённости.'
}, {
  user: { name: 'AI-помощник', description: 'Соавтор отчётов', avatar: { src: '/b24ui/avatar/assistant.png', loading: 'lazy' as const } },
  quote: 'Готовлю сводку по воронке за минуту: данные берутся прямо из CRM, без выгрузок в таблицы.'
}, {
  user: { name: 'Команда Bitrix24 UI', description: 'Разработчики', avatar: { src: '/b24ui/avatar/b24-logo.jpg', loading: 'lazy' as const } },
  quote: 'Приложение для Маркета собрали на готовых компонентах за неделю: формы, таблицы и страницы выглядят как сам Битрикс24.'
}, {
  user: { name: 'Иван Смирнов', description: 'Интегратор', avatar: { src: '/b24ui/avatar/employee.png', loading: 'lazy' as const } },
  quote: 'Тёмная тема и дизайн-система air работают из коробки — клиентам не приходится объяснять, где что находится.'
}]
</script>

<template>
  <B24Marquee pause-on-hover :overlay="false" :b24ui="{ root: '[--gap:--spacing(4)] [--duration:40s]', content: 'w-auto py-1' }">
    <B24PageCard
      v-for="(testimonial, index) in testimonials"
      :key="index"
      variant="outline"
      :description="testimonial.quote"
      :b24ui="{ description: 'before:content-[open-quote] after:content-[close-quote] line-clamp-4' }"
      class="w-64 shrink-0"
    >
      <template #footer>
        <B24User v-bind="testimonial.user" size="lg" />
      </template>
    </B24PageCard>
  </B24Marquee>
</template>
