<script setup lang="ts">
import type { TableColumn, ChatMessageProps } from '@bxshefby/b24ui-nuxt'

// Оверлеи (окно, списки выбора) — в контейнер с base-mode, как в превью примеров (bx-shef/b24-ui#57)
providePreviewPortal()

const timers = new Set<ReturnType<typeof setTimeout>>()
function later(fn: () => void, ms: number) {
  const id = setTimeout(() => {
    timers.delete(id)
    fn()
  }, ms)
  timers.add(id)
}
onBeforeUnmount(() => {
  timers.forEach(clearTimeout)
  timers.clear()
})

const modalOpen = ref(false)
const loading = ref(false)
function fakeLoad() {
  loading.value = true
  later(() => (loading.value = false), 1500)
}

const name = ref('')
const stage = ref('work')
const stages = [
  { label: 'Новая', value: 'new' },
  { label: 'В работе', value: 'work' },
  { label: 'Счёт выставлен', value: 'invoice' },
  { label: 'Успешно завершена', value: 'won' }
]
const manager = ref<string | undefined>(undefined)
const managers = ['Анна Смирнова', 'Иван Петров', 'Мария Кузнецова', 'Олег Новиков']

type Deal = { id: string, title: string, client: string, stage: 'work' | 'invoice' | 'won', sum: number }
const deals: Deal[] = [
  { id: '1204', title: 'Поставка оборудования', client: 'ООО «Вектор»', stage: 'work', sum: 480000 },
  { id: '1203', title: 'Годовое обслуживание', client: 'ИП Лебедев', stage: 'invoice', sum: 126000 },
  { id: '1202', title: 'Внедрение CRM', client: 'АО «Север»', stage: 'won', sum: 920000 },
  { id: '1201', title: 'Консультация', client: 'ООО «Гранит»', stage: 'work', sum: 35000 }
]
// На телефоне остаются №, «Сделка» и «Сумма»
const hideOnPhone = { class: { th: 'hidden sm:table-cell', td: 'hidden sm:table-cell' } }
const columns: TableColumn<Deal>[] = [
  { accessorKey: 'id', header: '№' },
  { accessorKey: 'title', header: 'Сделка' },
  { accessorKey: 'client', header: 'Клиент', meta: hideOnPhone },
  { accessorKey: 'stage', header: 'Стадия', meta: hideOnPhone },
  { accessorKey: 'sum', header: 'Сумма' }
]
const stageView = {
  work: { label: 'В работе', color: 'air-primary' as const },
  invoice: { label: 'Счёт выставлен', color: 'air-primary-warning' as const },
  won: { label: 'Успешно', color: 'air-primary-success' as const }
}
const money = new Intl.NumberFormat('ru-RU')

const input = ref('')
const messages = ref<ChatMessageProps[]>([
  { id: '1', role: 'user', parts: [{ type: 'text', text: 'Какие сделки сегодня без активности?' }] },
  { id: '2', role: 'assistant', parts: [{ type: 'text', text: 'Таких две: «Консультация» и «Годовое обслуживание». Запланировать звонок?' }] }
])
const chatStatus = ref<'ready' | 'streaming'>('ready')
function onSubmit() {
  const text = input.value.trim()
  if (!text || chatStatus.value !== 'ready') return
  const id = String(Date.now())
  messages.value = [...messages.value, { id, role: 'user', parts: [{ type: 'text', text }] }]
  input.value = ''
  chatStatus.value = 'streaming'
  later(() => {
    messages.value = [...messages.value, { id: `${id}-a`, role: 'assistant', parts: [{ type: 'text', text: 'Готово, это пример: ответ подставлен на странице.' }] }]
    chatStatus.value = 'ready'
  }, 900)
}
</script>

<template>
  <B24Container class="px-[22px] lg:px-8 py-8 sm:py-12">
    <div class="mb-6 sm:mb-8 sm:text-center">
      <h2 class="mb-2 text-3xl sm:text-4xl font-bold text-label">
        Настоящие компоненты
      </h2>
      <p class="mb-0 text-description text-(length:--ui-font-size-lg)">
        Это не картинки: поля вводятся, списки открываются, окно закрывается.
      </p>
    </div>

    <div class="vsk-preview base-mode rounded-(--ui-border-radius-md) p-3 sm:p-5 grid gap-3 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
      <section class="min-w-0 p-4 rounded-(--ui-border-radius-md) bg-(--ui-color-design-outline-bg-alt) border border-(--ui-color-divider-accent)" aria-label="Кнопки и модальное окно">
        <h3 class="mb-3 mt-0 text-[13px] font-semibold tracking-wide uppercase text-description">
          Кнопки и окно
        </h3>
        <div class="flex flex-wrap gap-2">
          <B24Button label="Основная" color="air-primary" />
          <B24Button label="Успех" color="air-primary-success" />
          <B24Button label="Вторичная" color="air-secondary" />
          <B24Button label="Третичная" color="air-tertiary" />
          <B24Button label="Запуск" icon="i-bx24-outline-rocket" color="air-primary-copilot" :loading="loading" @click="fakeLoad" />
        </div>
        <B24Modal
          v-model:open="modalOpen"
          title="Новая сделка"
          description="Окно собрано из компонентов Bitrix24 UI."
        >
          <B24Button label="Открыть модальное окно" color="air-secondary-accent-2" class="mt-1" />
          <template #body>
            <B24Input v-model="name" placeholder="Название сделки" class="w-full" />
          </template>
          <template #footer>
            <B24Button label="Создать" color="air-primary-success" @click="modalOpen = false" />
            <B24Button label="Отмена" color="air-tertiary" @click="modalOpen = false" />
          </template>
        </B24Modal>
      </section>

      <section class="min-w-0 p-4 rounded-(--ui-border-radius-md) bg-(--ui-color-design-outline-bg-alt) border border-(--ui-color-divider-accent)" aria-label="Поля и выбор">
        <h3 class="mb-3 mt-0 text-[13px] font-semibold tracking-wide uppercase text-description">
          Поля и выбор
        </h3>
        <div class="flex flex-col gap-3">
          <B24Input v-model="name" placeholder="Название сделки" icon="i-bx24-outline-search" class="w-full" />
          <B24Select v-model="stage" :items="stages" aria-label="Стадия" class="w-full" />
          <B24SelectMenu v-model="manager" :items="managers" placeholder="Ответственный" aria-label="Ответственный" class="w-full" />
        </div>
      </section>

      <section class="min-w-0 p-4 rounded-(--ui-border-radius-md) bg-(--ui-color-design-outline-bg-alt) border border-(--ui-color-divider-accent)" aria-label="Карточка как в CRM">
        <h3 class="mb-3 mt-0 text-[13px] font-semibold tracking-wide uppercase text-description">
          Карточка как в CRM
        </h3>
        <B24Card variant="outline-alt">
          <div class="flex items-start gap-3">
            <B24Avatar text="АС" size="lg" />
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-semibold">Сделка #1204</span>
                <B24Badge label="В работе" color="air-primary" />
              </div>
              <p class="mb-0 mt-1 text-sm text-description">
                Поставка оборудования · ООО «Вектор»
              </p>
            </div>
          </div>
          <div class="mt-3 text-2xl font-bold">
            480 000 BYN
          </div>
          <template #footer>
            <div class="flex gap-2">
              <B24Button label="Позвонить" size="sm" color="air-primary" />
              <B24Button label="Написать" size="sm" color="air-tertiary" />
            </div>
          </template>
        </B24Card>
      </section>

      <section class="min-w-0 p-4 rounded-(--ui-border-radius-md) bg-(--ui-color-design-outline-bg-alt) border border-(--ui-color-divider-accent) md:col-span-2" aria-label="Таблица">
        <h3 class="mb-3 mt-0 text-[13px] font-semibold tracking-wide uppercase text-description">
          Таблица
        </h3>
        <B24Table :data="deals" :columns="columns" class="w-full">
          <template #stage-cell="{ row }">
            <B24Badge v-bind="stageView[row.original.stage]" />
          </template>
          <template #sum-cell="{ row }">
            {{ money.format(row.original.sum) }}
          </template>
        </B24Table>
      </section>

      <section class="min-w-0 p-4 rounded-(--ui-border-radius-md) bg-(--ui-color-design-outline-bg-alt) border border-(--ui-color-divider-accent)" aria-label="Мини-чат">
        <h3 class="mb-3 mt-0 text-[13px] font-semibold tracking-wide uppercase text-description">
          Чат
        </h3>
        <div class="flex flex-col gap-3">
          <B24ChatMessages :messages="messages" :status="chatStatus" :should-auto-scroll="false" compact class="max-h-56 overflow-y-auto" />
          <B24ChatPrompt
            v-model="input"
            placeholder="Спросите о сделках"
            :status="chatStatus"
            :autofocus="false"
            @submit="onSubmit"
          >
            <B24ChatPromptSubmit :status="chatStatus" icon="i-bx24-outline-send" />
          </B24ChatPrompt>
        </div>
      </section>
    </div>
  </B24Container>
</template>
