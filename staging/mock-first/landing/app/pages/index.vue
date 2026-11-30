<script setup lang="ts">
const benefits = [
  { title: 'Замер', description: 'Мастер фиксирует размеры, розетки и положение выводов.' },
  { title: 'Проект', description: 'Дизайнер согласует эскиз, материалы и смету.' },
  { title: 'Монтаж', description: 'Бригада собирает кухню и передаёт акт приёмки.' }
]
const email = ref('')
const sent = ref(false)
</script>

<template>
  <main>
    <B24PageHero
      title="Кухня по вашим размерам"
      description="Как проходит заказ кухни: от заявки на замер и согласования проекта до монтажа и приёмки."
      :links="[
        { to: '#request', label: 'Запросить замер', color: 'air-primary' },
        { to: '#benefits', label: 'Этапы заказа', color: 'air-secondary' }
      ]"
    />
    <B24PageSection id="project" tabindex="-1" title="Проект кухни · Линия" orientation="horizontal"
      ><template #body>
        <dl>
          <div>
            <dt>Планировка</dt>
            <dd>Угловая</dd>
          </div>
          <div>
            <dt>Фасады</dt>
            <dd>Шпон дуба</dd>
          </div>
          <div>
            <dt>Размер по стенам</dt>
            <dd>3,2 × 2,1 м</dd>
          </div>
        </dl> </template
      ><img
        class="project-photo"
        src="/kitchen.webp"
        width="1440"
        height="810"
        alt="Угловая кухня со шпонированными фасадами и каменной столешницей"
    ></B24PageSection>
    <B24PageSection id="benefits" title="Этапы заказа"
      ><B24PageGrid
        ><B24PageCard v-for="benefit in benefits" :key="benefit.title" v-bind="benefit" /></B24PageGrid
    ></B24PageSection>
    <B24PageCTA
      id="request"
      tabindex="-1"
      title="Заявка на замер"
      description="Оставьте тестовый адрес, чтобы проверить оформление заявки."
      ><template #body>
        <form class="grid justify-items-start gap-3" @submit.prevent="sent = true">
          <label class="grid gap-1">
            Email для подтверждения (демо)
            <B24Input v-model="email" type="email" required @update:model-value="sent = false" />
          </label>
          <B24Button type="submit" color="air-primary" label="Отправить заявку" />
          <p v-if="sent" role="status">Демо-заявка на замер принята локально. Письмо не отправляется.</p>
        </form>
      </template></B24PageCTA
    >
  </main>
</template>
