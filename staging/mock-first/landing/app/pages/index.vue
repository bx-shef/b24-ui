<script setup lang="ts">
const benefits = [
  { title: 'Замер', description: 'Мастер фиксирует размеры, розетки и положение выводов.' },
  { title: 'Проект', description: 'Дизайнер согласует эскиз, материалы и смету.' },
  { title: 'Монтаж', description: 'Бригада собирает кухню и передаёт акт приёмки.' }
]
const title = 'Кухни на заказ в Минске · Форма дерева'
const description =
  'Замер, проект и монтаж кухни в Минске. Посмотрите угловую кухню «Линия» и выберите работы для своего помещения.'
useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogImageAlt: 'Проект кухни «Линия» в дубовом шпоне'
})
useHead({
  script: [
    {
      type: 'application/ld+json',
      textContent: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: title,
        description,
        url: 'https://landing.templates.bx-shef.by/',
        about: { '@type': 'Service', name: 'Демонстрационный проект кухни', areaServed: 'Минск' }
      })
    }
  ]
})
const email = ref('')
const sent = ref(false)
function submitRequest() {
  if (sent.value) return
  sent.value = true
  trackAction('demo_measure_request')
}
</script>

<template>
  <main>
    <B24PageHero
      class="studio-hero"
      orientation="horizontal"
      headline="Столярная студия · Минск"
      title="Кухня по вашим размерам"
      :b24ui="{
        container: 'py-10 sm:py-16 lg:py-20 gap-8 lg:gap-12',
        title: 'text-5xl sm:text-7xl tracking-tight',
        description: 'max-w-xl'
      }"
      description="Сначала мастер снимет размеры и отметит выводы воды. По ним дизайнер подготовит план мебели и смету, которые вы согласуете до сборки."
      :links="[
        { to: '#request', label: 'Запросить замер', color: 'air-primary' },
        { to: '#benefits', label: 'Этапы заказа', color: 'air-secondary' }
      ]"
    >
      <figure class="project-figure">
        <img
          class="w-full"
          src="/kitchen.webp"
          width="1440"
          height="810"
          alt="Угловая кухня со шпонированными фасадами и каменной столешницей"
        >
        <figcaption>
          <strong>Проект «Линия»</strong><span>Шпон дуба · угловая кухня 3,2 × 2,1 м</span>
        </figcaption>
      </figure>
    </B24PageHero>
    <B24PageSection
      id="project"
      tabindex="-1"
      title="Проект кухни · Линия"
      description="Три решения, которые мастер и заказчик зафиксировали до запуска в производство."
    >
      <B24PageGrid>
        <B24PageCard
          title="Угловая планировка"
          description="Мойка и варочная панель размещены на соседних стенах. Угол оставляет свободное место для подготовки продуктов."
        />
        <B24PageCard
          title="Шпон дуба"
          description="Фасады согласованы по образцу при освещении кухни. Рабочая поверхность — каменная столешница."
        />
        <B24PageCard
          title="3,2 × 2,1 м"
          description="После чистовой отделки мастер сверяет длину стен, положение розеток и выводов воды."
        />
      </B24PageGrid>
    </B24PageSection>
    <B24PageSection
      id="benefits"
      class="studio-band"
      headline="От замера до приёмки"
      title="Этапы заказа"
      orientation="horizontal"
    >
      <ol class="process-list">
        <li v-for="(benefit, index) in benefits" :key="benefit.title">
          <span aria-hidden="true">{{ index + 1 }}</span>
          <div>
            <h3>{{ benefit.title }}</h3>
            <p>{{ benefit.description }}</p>
          </div>
        </li>
      </ol>
    </B24PageSection>
    <B24PageCTA
      id="request"
      tabindex="-1"
      title="Заявка на замер"
      description="Оставьте тестовый адрес, чтобы проверить оформление заявки."
      ><template #body>
        <form class="grid justify-items-start gap-3" @submit.prevent="submitRequest">
          <label class="grid gap-1">
            Email для подтверждения (демо)
            <B24Input
              v-model="email"
              type="email"
              required
              @focus.once="trackAction('form_start')"
              @update:model-value="sent = false"
            />
          </label>
          <B24Button type="submit" color="air-primary" label="Отправить заявку" />
          <p v-if="sent" role="status">Демо-заявка на замер принята локально. Письмо не отправляется.</p>
        </form>
      </template></B24PageCTA
    >
  </main>
</template>
