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
  ogImageAlt: 'Тарифы для выездного сервиса',
  title: 'Тарифы · Маршрут',
  ogTitle: 'Тарифы · Маршрут',
  description: 'Сравните варианты для одной бригады и сети сервисных участков.',
  ogDescription: 'Сравните варианты для одной бригады и сети сервисных участков.'
})
</script>

<template>
  <main>
    <B24PageHero
      headline="Тарифы · Демо"
      :b24ui="{ container: 'py-10 sm:py-14 lg:py-16', title: 'text-4xl sm:text-6xl' }"
      title="Тарифы для выездного сервиса"
      description="Демонстрационный расчёт в белорусских рублях для одной бригады и сети участков."
    >
      <template #links
        ><B24Tabs
          v-model="cycle"
          :items="cycles"
          :content="false"
          size="sm"
          @update:model-value="trackAction('pricing_cycle_change')"
      /></template>
    </B24PageHero>
    <B24Container>
      <B24PageGrid
        ><B24PageCard
          v-for="plan in plans"
          :key="plan.title"
          :title="plan.title"
          :description="plan.description"
        >
          <p class="text-3xl font-bold">
            {{ cycle === 'year' ? plan.year : plan.month }} BYN
            {{ cycle === 'year' ? 'за год' : 'за месяц' }}
          </p>
          <template #footer
            ><B24Button
              color="air-primary"
              :to="{ path: '/signup', query: { plan: plan.title, cycle } }"
              :label="'Выбрать тариф «' + plan.title + '»'"
              @click="trackAction('plan_select')"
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
