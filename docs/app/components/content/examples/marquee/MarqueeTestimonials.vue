<script setup lang="ts">
import type { UserProps } from '@bxshefby/b24ui-nuxt'

const testimonials: { user: UserProps, quote: string }[] = [{
  user: { name: 'Руководитель отдела продаж', description: 'Оптовая торговля' },
  quote: 'Сделки, звонки и переписка с клиентом в одной карточке: менеджеры перестали терять заявки, а я вижу воронку целиком.'
}, {
  user: { name: 'Директор по маркетингу', description: 'Сеть клиник' },
  quote: 'Формы с сайта сразу попадают в CRM, а записи на приём — в календарь врача. Пропущенных обращений почти не осталось.'
}, {
  user: { name: 'Руководитель проектов', description: 'Студия разработки' },
  quote: 'Задачи с подзадачами, сроками и учётом времени заменили нам три разных сервиса.'
}, {
  user: { name: 'Главный бухгалтер', description: 'Производственная компания' },
  quote: 'Счета и акты формируются из сделки, согласование идёт через бизнес-процесс — без писем и распечаток.'
}, {
  user: { name: 'HR-менеджер', description: 'Розничная сеть' },
  quote: 'Новые сотрудники получают доступы и регламенты в первый день, а заявления на отпуск согласуются за пару кликов.'
}, {
  user: { name: 'Руководитель службы поддержки', description: 'Интернет-магазин' },
  quote: 'Обращения из мессенджеров и почты приходят в одну очередь открытых линий, и ни одно не остаётся без ответа.'
}]
</script>

<template>
  <div class="flex flex-col gap-4 w-full">
    <B24Marquee
      v-for="reverse in [false, true]"
      :key="String(reverse)"
      pause-on-hover
      :reverse="reverse"
      :overlay="false"
      :b24ui="{ root: '[--gap:--spacing(4)]', content: 'w-auto py-1' }"
    >
      <B24PageCard
        v-for="(testimonial, index) in testimonials"
        :key="index"
        variant="outline"
        :description="testimonial.quote"
        :b24ui="{
          description: 'before:content-[open-quote] after:content-[close-quote] line-clamp-3'
        }"
        class="w-64 shrink-0"
      >
        <template #footer>
          <B24User v-bind="testimonial.user" size="xl" :b24ui="{ description: 'line-clamp-1' }" />
        </template>
      </B24PageCard>
    </B24Marquee>
  </div>
</template>
