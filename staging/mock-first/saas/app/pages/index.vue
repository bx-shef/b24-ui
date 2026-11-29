<script setup lang="ts">
const plans = [
  { title: 'Команда', description: 'Общие задачи и рабочие пространства для небольшой команды.' },
  { title: 'Компания', description: 'Несколько рабочих пространств и распределение ролей.' }
]
</script>

<template>
  <B24Container class="grid gap-4 py-8 text-(--ui-color-base-0)">
    <h1 class="text-3xl font-bold">
      Тарифы
    </h1>
    <B24PageGrid>
      <B24PageCard v-for="plan in plans" :key="plan.title" v-bind="plan">
        <template #footer>
          <B24Button :to="{ path: '/signup', query: { plan: plan.title } }" :label="'Выбрать тариф «' + plan.title + '»'" />
        </template>
      </B24PageCard>
    </B24PageGrid>
  </B24Container>
</template>
