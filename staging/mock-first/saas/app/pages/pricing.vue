<script setup lang="ts">
const cycle = ref('month')
const cycles = [
  { label: 'За месяц', value: 'month' },
  { label: 'За год', value: 'year' }
]
const faq = [
  {
    label: 'Как выбрать вариант для одного участка?',
    content:
      'Для одного диспетчера и одной выездной команды подходит «Бригада». Когда диспетчеры передают заявки между участками, откройте вариант «Сеть участков».'
  },
  {
    label: 'Что произойдёт после регистрации?',
    content:
      'Форма проверит введённые тестовые данные в браузере. Оплата и подключение к порталу для этого примера не нужны.'
  }
]
const plans = [
  {
    title: 'Бригада',
    month: 40,
    year: 400,
    description: 'Один диспетчер назначает выезды и принимает отчёты мастеров.'
  },
  {
    title: 'Сеть участков',
    month: 90,
    year: 900,
    description: 'Руководители участков распределяют заявки между несколькими бригадами.'
  }
]
useSeoMeta({
  title: 'Тарифы · Маршрут',
  ogTitle: 'Тарифы · Маршрут',
  description: 'Сравните варианты для одной бригады и сети сервисных участков.',
  ogDescription: 'Сравните варианты для одной бригады и сети сервисных участков.'
})
</script>

<template>
  <main>
    <B24PageHero
      title="Тарифы для выездного сервиса"
      description="Демонстрационный расчёт в белорусских рублях для одной бригады и сети участков."
    >
      <template #links><B24Tabs v-model="cycle" :items="cycles" :content="false" size="sm" /></template>
    </B24PageHero>
    <B24Container>
      <B24PageGrid
        ><B24PageCard
          v-for="plan in plans"
          :key="plan.title"
          :title="plan.title"
          :description="plan.description"
        >
          <p class="text-xl font-bold">
            {{ cycle === 'year' ? plan.year : plan.month }} BYN
            {{ cycle === 'year' ? 'за год' : 'за месяц' }}
          </p>
          <template #footer
            ><B24Button
              color="air-primary"
              :to="{ path: '/signup', query: { plan: plan.title, cycle } }"
              :label="'Выбрать тариф «' + plan.title + '»'"
          /></template> </B24PageCard
      ></B24PageGrid>
    </B24Container>
    <B24PageSection title="Вопросы о выборе тарифа"
      ><B24Accordion
        :items="faq"
        type="multiple"
        :default-value="['0']"
        class="max-w-3xl mx-auto w-full"
    /></B24PageSection>
  </main>
</template>
