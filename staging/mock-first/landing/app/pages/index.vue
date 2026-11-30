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
  <B24Container class="grid gap-10 py-8 text-(--ui-color-base-0)">
    <section class="intro">
      <h1>Кухня по вашим размерам</h1>
      <p>Как проходит заказ кухни: от заявки на замер и согласования проекта до монтажа и приёмки.</p>
      <div class="intro-actions">
        <B24Button to="#request" label="Запросить замер" /><B24Button
          to="#benefits"
          label="Этапы заказа"
        />
      </div>
    </section>
    <section id="project" tabindex="-1" class="project">
      <img
        class="project-photo"
        src="/kitchen.webp"
        width="1440"
        height="810"
        alt="Угловая кухня со шпонированными фасадами и каменной столешницей"
      >
      <h2>Проект кухни · Линия</h2>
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
      </dl>
    </section>
    <section aria-labelledby="benefits" class="grid gap-4">
      <h2 id="benefits" class="text-2xl font-bold">Этапы заказа</h2>
      <B24PageGrid>
        <B24PageCard v-for="benefit in benefits" :key="benefit.title" v-bind="benefit" />
      </B24PageGrid>
    </section>
    <B24PageSection
      id="request"
      tabindex="-1"
      title="Заявка на замер"
      description="Оставьте тестовый адрес, чтобы проверить оформление заявки."
      ><B24PageCard>
        <form class="grid justify-items-start gap-3" @submit.prevent="sent = true">
          <label class="grid gap-1">
            Email для подтверждения (демо)
            <B24Input v-model="email" type="email" required @update:model-value="sent = false" />
          </label>
          <B24Button type="submit" label="Отправить заявку" />
          <p v-if="sent" role="status">Демо-заявка на замер принята локально. Письмо не отправляется.</p>
        </form>
      </B24PageCard></B24PageSection
    >
  </B24Container>
</template>
