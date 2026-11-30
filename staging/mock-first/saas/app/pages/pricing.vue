<script setup lang="ts">
const plans = [
  {
    title: 'Бригада',
    description: 'Один диспетчер назначает выезды и принимает отчёты мастеров.',
  },
  {
    title: 'Сеть участков',
    description:
      'Руководители участков распределяют заявки между несколькими бригадами.',
  },
]
useSeoMeta({
  title: 'Тарифы · Маршрут',
  ogTitle: 'Тарифы · Маршрут',
  description: 'Сравните варианты для одной бригады и сети сервисных участков.',
  ogDescription:
    'Сравните варианты для одной бригады и сети сервисных участков.',
})
</script>

<template>
  <B24Container class="py-10">
    <h1 class="section-head">Тарифы</h1>
    <B24PageGrid>
      <B24PageCard v-for="plan in plans" :key="plan.title" v-bind="plan">
        <template #footer>
          <B24Button
            :to="{ path: '/signup', query: { plan: plan.title } }"
            :label="'Выбрать тариф «' + plan.title + '»'"
          />
        </template>
      </B24PageCard>
    </B24PageGrid>
  </B24Container>
</template>
