<script setup lang="ts">
const plans = [
  { title: 'Бригада', description: 'Один диспетчер назначает выезды и принимает отчёты мастеров.' },
  {
    title: 'Сеть участков',
    description: 'Руководители участков распределяют заявки между несколькими бригадами.'
  }
]
</script>

<template>
  <B24Container class="grid gap-4 py-8 text-(--ui-color-base-0)">
    <section class="intro">
      <h1>Диспетчерская выездного сервиса</h1>
      <p>
        Рабочее пространство сервисной компании: сравните варианты для одной бригады и сети участков.
      </p>
      <div class="intro-actions">
        <B24Button to="#plans" label="Сравнить варианты" /><B24Button
          to="/docs"
          label="Как начать работу"
        />
      </div>
    </section>
    <section class="dispatch" aria-labelledby="dispatch-title">
      <h2 id="dispatch-title">Доска диспетчера</h2>
      <dl>
        <div>
          <dt>Принята</dt>
          <dd>Диагностика котла</dd>
        </div>
        <div>
          <dt>На выезде</dt>
          <dd>Замена насоса</dd>
        </div>
        <div>
          <dt>Акт готов</dt>
          <dd>Обслуживание бойлера</dd>
        </div>
      </dl>
    </section>
    <h2 id="plans" class="section-head">Тарифы</h2>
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
