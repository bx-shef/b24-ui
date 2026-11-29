<script setup lang="ts">
const benefits = [
  { title: 'Общая картина', description: 'Вся команда видит текущие задачи и договорённости.' },
  { title: 'Быстрый старт', description: 'Первый сценарий работает на локальных данных.' },
  { title: 'Согласованный интерфейс', description: 'Формы и навигация используют Bitrix24 UI.' }
]
const email = ref('')
const sent = ref(false)
</script>

<template>
  <B24Container class="grid gap-10 py-8 text-(--ui-color-base-0)">
    <B24PageSection title="Рабочее пространство команды" description="Планируйте работу и сохраняйте договорённости в одном месте.">
      <B24Button to="#request" label="Запросить демо" />
    </B24PageSection>
    <section aria-labelledby="benefits" class="grid gap-4">
      <h2 id="benefits" class="text-2xl font-bold">
        Преимущества
      </h2>
      <B24PageGrid>
        <B24PageCard v-for="benefit in benefits" :key="benefit.title" v-bind="benefit" />
      </B24PageGrid>
    </section>
    <B24Card id="request">
      <h2 class="mb-3 text-xl font-bold">
        Запросить демо
      </h2>
      <form class="grid justify-items-start gap-3" @submit.prevent="sent = true">
        <label class="grid gap-1">
          Рабочий email
          <B24Input v-model="email" type="email" required @update:model-value="sent = false" />
        </label>
        <B24Button type="submit" label="Отправить заявку" />
        <p v-if="sent" role="status">
          Заявка подтверждена в демонстрационном режиме.
        </p>
      </form>
    </B24Card>
    <section aria-labelledby="partners">
      <h2 id="partners" class="text-xl font-bold">
        Команды в демо
      </h2>
      <ul class="mt-3 flex flex-wrap gap-3">
        <li v-for="team in ['Север', 'Вектор', 'Орбита']" :key="team" class="rounded border px-4 py-2 font-bold">
          {{ team }}
        </li>
      </ul>
    </section>
  </B24Container>
</template>
