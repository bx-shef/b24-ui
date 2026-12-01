<script setup lang="ts">
const route = useRoute()
const router = useRouter()
const section = (hash: string) => ({ path: route.path, query: route.query, hash })
const title = 'Декабрьский монтаж кухни · Форма дерева'
const description =
  'Сравните стоимость сборки кухни, установки встроенной техники и подключения мойки в Минске. Условия демонстрационного предложения для новых и постоянных клиентов.'
useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogImage: 'https://landing.templates.bx-shef.by/og-offers.png',
  ogImageAlt: 'Декабрьский монтаж кухни в Минске — скидка до 20%',
  twitterImage: 'https://landing.templates.bx-shef.by/og-offers.png'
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
        url: 'https://landing.templates.bx-shef.by/offers',
        about: {
          '@type': 'Service',
          name: 'Демонстрационное предложение на монтаж кухни',
          areaServed: 'Минск'
        }
      })
    }
  ]
})
const segments = [
  { label: 'Первый заказ', value: 'new' },
  { label: 'Уже заказывали', value: 'existing' }
]
const segment = computed({
  get: () => (route.query.segment === 'existing' ? 'existing' : 'new'),
  set: (value: string) => {
    if (value === segment.value) return
    void router.replace({
      path: route.path,
      query: { ...route.query, segment: value },
      hash: '#prices'
    })
  }
})
watch(segment, () => trackAction('offer_segment_change'))
const packages = [
  { title: 'Сборка', price: 400, description: 'Соберём шкафы, навесим фасады и отрегулируем петли.' },
  {
    title: 'Сборка и техника',
    price: 600,
    description: 'Соберём кухню и установим духовку и посудомоечную машину в готовые ниши.'
  },
  {
    title: 'Полный монтаж',
    price: 800,
    description: 'Дополнительно установим столешницу, врежем мойку и подключим её к готовым выводам.'
  }
]
const discount = computed(() => (segment.value === 'existing' ? 20 : 10))
const amount = (price: number) => (price * (100 - discount.value)) / 100
const jobs = ['Только шкафы', 'Шкафы и техника', 'Техника, мойка и столешница']
const job = ref('')
const recommended = computed(() => packages[jobs.indexOf(job.value)])
const chosen = ref(packages[0]!)
const email = ref('')
const sent = ref(false)
watch([chosen, segment, email], () => {
  sent.value = false
})
const rules = [
  {
    label: 'Когда действует предложение?',
    content:
      'Пример рассчитан на заявки с 1 по 31 декабря 2026 года включительно. Дату монтажа согласуют после замера.'
  },
  {
    label: 'Кому положена скидка?',
    content:
      'Для первого заказа скидка составляет 10%, для повторного — 20%. Скидки применяются только к работе монтажников.'
  },
  {
    label: 'Что оплачивается отдельно?',
    content:
      'Мебель, техника, материалы и перенос коммуникаций в расчёт не входят. Пример рассчитан на монтаж в Минске.'
  }
]
function selectPackage(pack: (typeof packages)[number]) {
  document.getElementById('request')?.focus({ preventScroll: true })
  chosen.value = pack
  trackAction('select_package')
}
function submitRequest() {
  if (sent.value) return
  sent.value = true
  trackAction('demo_lead_submit')
}
</script>

<template>
  <main>
    <B24PageHero
      orientation="horizontal"
      class="offer-hero"
      :b24ui="{
        container: 'py-8 sm:py-14 lg:py-20 gap-6 lg:gap-12',
        title: 'text-4xl sm:text-6xl lg:text-7xl tracking-tight',
        body: 'mt-5',
        footer: 'mt-5'
      }"
      title="Монтаж кухни со скидкой до 20%"
      description="Первый заказ — скидка 10% на работы. Уже заказывали в студии? Скидка на монтаж составит 20%."
      :links="[
        { label: 'Посмотреть цены', to: section('#prices'), color: 'air-primary' },
        { label: 'Условия акции', to: section('#conditions'), color: 'air-secondary' }
      ]"
    >
      <template #headline>1–31 декабря 2026 · Минск · Демоакция</template>
      <template #body
        ><p class="offer-price" aria-live="polite">
          <span>Сборка шкафов</span><strong>{{ amount(packages[0]!.price) }} BYN</strong><s>400 BYN</s>
        </p></template
      >
      <img
        src="/installation.webp"
        width="1440"
        height="960"
        alt="Мастер регулирует скрытую петлю кухонного шкафа"
        class="work-photo"
        fetchpriority="high"
      >
    </B24PageHero>

    <B24PageSection
      id="prices"
      class="studio-band scroll-mt-16"
      :b24ui="{ container: 'py-10 sm:py-16 lg:py-20' }"
      title="Сколько стоит монтаж?"
      description="Выберите свой вариант, чтобы увидеть цену пакета работ со скидкой. Все суммы в белорусских рублях."
    >
      <B24Tabs v-model="segment" :items="segments" :content="false" class="mx-auto mb-6" />
      <B24PageGrid>
        <B24PageCard
          v-for="pack in packages"
          :key="pack.title"
          :title="pack.title"
          :description="pack.description"
        >
          <div>
            <p class="text-2xl font-bold">{{ amount(pack.price) }} BYN</p>
            <p>
              Вместо <s>{{ pack.price }} BYN</s> · скидка {{ discount }}%
            </p>
          </div>
          <template #footer
            ><B24Button
              :to="section('#request')"
              :label="'Выбрать «' + pack.title + '»'"
              @click="selectPackage(pack)"
          /></template>
        </B24PageCard>
      </B24PageGrid>
    </B24PageSection>

    <B24PageSection
      id="selection"
      class="scroll-mt-16"
      title="Какие работы вам нужны?"
      description="Отметьте самый полный список работ для вашей кухни."
    >
      <B24RadioGroup v-model="job" :items="jobs" aria-label="Состав работ" />
      <div aria-live="polite">
        <B24PageCard
          v-if="recommended"
          :title="recommended.title"
          :description="'Подходящий пакет · ' + amount(recommended.price) + ' BYN'"
        >
          <B24Button
            :to="section('#request')"
            label="Запросить этот пакет"
            @click="selectPackage(recommended!)"
          />
        </B24PageCard>
      </div>
    </B24PageSection>

    <B24PageSection id="conditions" class="scroll-mt-16" title="Условия акции">
      <B24Accordion :items="rules" type="multiple" :default-value="['0']" />
    </B24PageSection>
    <B24PageCTA
      id="request"
      tabindex="-1"
      class="scroll-mt-16"
      title="Заявка на монтаж"
      description="Форма работает в деморежиме. Введите тестовый адрес."
    >
      <template #body
        ><form class="grid gap-4 justify-items-start" @submit.prevent="submitRequest">
          <p>{{ chosen.title }} · {{ amount(chosen.price) }} BYN</p>
          <label class="grid gap-1"
            >Email для подтверждения
            <B24Input v-model="email" type="email" required @focus.once="trackAction('form_start')"
          /></label>
          <B24Button label="Отправить заявку" type="submit" color="air-primary" />
          <p v-if="sent" role="status">Демо-заявка на пакет «{{ chosen.title }}» принята в браузере.</p>
        </form></template
      >
    </B24PageCTA>
  </main>
</template>
