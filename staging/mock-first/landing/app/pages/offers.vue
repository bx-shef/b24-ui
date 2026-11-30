<script setup lang="ts">
const route = useRoute()
const router = useRouter()
const section = (hash: string) => ({ path: route.path, query: route.query, hash })
const title = 'Декабрьский монтаж кухни · Форма дерева'
const description =
  'Сравните стоимость сборки, подключения техники и установки кухни в Минске. Условия демонстрационного предложения для новых и постоянных клиентов.'
useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogImageAlt: 'Кухня студии «Форма дерева»'
})

const segments = [
  { label: 'Первый заказ', value: 'new' },
  { label: 'Уже заказывали', value: 'existing' }
]
const segment = computed({
  get: () => (route.query.segment === 'existing' ? 'existing' : 'new'),
  set: (value: string) => {
    void router.replace({
      path: route.path,
      query: { ...route.query, segment: value },
      hash: route.hash
    })
  }
})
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
      'Пример рассчитан на заявки с 1 по 31 декабря 2026 года включительно. Дату выезда согласуют после замера.'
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
</script>

<template>
  <main>
    <B24PageHero
      orientation="horizontal"
      title="Монтаж кухни со скидкой до 20%"
      description="Подберите работы для вашей кухни. Скидка зависит от того, обращались ли вы в студию раньше."
      :links="[
        { label: 'Посмотреть цены', to: section('#prices'), color: 'air-primary' },
        { label: 'Условия акции', to: section('#conditions'), color: 'air-secondary' }
      ]"
    >
      <template #headline>1–31 декабря 2026 · Минск · Демоакция</template>
      <img
        src="/kitchen.webp"
        width="1440"
        height="810"
        alt="Кухня с дубовыми фасадами и встроенной техникой"
        class="w-full rounded-xl"
      >
    </B24PageHero>

    <B24PageSection
      id="prices"
      class="mx-2 scroll-mt-16 rounded-2xl bg-(--ui-color-bg-content-secondary) sm:mx-6"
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
              @click="chosen = pack"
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
            @click="chosen = recommended!"
          />
        </B24PageCard>
      </div>
    </B24PageSection>

    <B24PageSection id="conditions" class="scroll-mt-16" title="Условия акции">
      <B24Accordion :items="rules" type="multiple" :default-value="['0']" />
    </B24PageSection>
    <B24PageCTA
      id="request"
      class="scroll-mt-16"
      title="Заявка на монтаж"
      description="Форма работает в деморежиме. Введите тестовый адрес."
    >
      <template #body
        ><form class="grid gap-4 justify-items-start" @submit.prevent="sent = true">
          <p>{{ chosen.title }} · {{ amount(chosen.price) }} BYN</p>
          <label class="grid gap-1"
            >Email для подтверждения <B24Input v-model="email" type="email" required
          /></label>
          <B24Button label="Отправить заявку" type="submit" color="air-primary" />
          <p v-if="sent" role="status">Демо-заявка на пакет «{{ chosen.title }}» принята в браузере.</p>
        </form></template
      >
    </B24PageCTA>
  </main>
</template>
