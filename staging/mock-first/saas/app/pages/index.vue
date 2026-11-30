<script setup lang="ts">
const stage = ref('intake')
const stages = [
  {
    label: 'Заявка',
    value: 'intake',
    title: 'Диагностика котла',
    detail: 'Диспетчер уточнил модель, адрес объекта и время доступа.'
  },
  {
    label: 'Выезд',
    value: 'visit',
    title: 'Мастер на объекте',
    detail: 'Бригада приняла задание, сверила симптомы и проверила насос.'
  },
  {
    label: 'Акт',
    value: 'act',
    title: 'Работа принята',
    detail: 'Заказчик подписал акт. Срок гарантии и материалы внесены в карточку.'
  }
]
const selected = computed(() => stages.find((item) => item.value === stage.value) ?? stages[0]!)
</script>

<template>
  <main>
    <B24PageHero
      title="Диспетчерская выездного сервиса"
      description="Рабочее пространство сервисной компании: сравните варианты для одной бригады и сети участков."
      :links="[
        { to: '/pricing', label: 'Сравнить варианты', color: 'air-primary' },
        { to: '/docs', label: 'Как начать работу', color: 'air-secondary' }
      ]"
    >
      <B24PageCard title="Карточка выезда" class="w-full max-w-3xl mx-auto">
        <B24Tabs v-model="stage" :items="stages" :content="false" aria-label="Этап выезда" />
        <p class="mt-4 text-xl font-bold">{{ selected.title }}</p>
        <p>{{ selected.detail }}</p>
      </B24PageCard>
    </B24PageHero>
    <B24PageSection
      title="Доска диспетчера"
      description="Этапы заявки от звонка до акта."
      orientation="horizontal"
      ><B24Card class="dispatch">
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
      </B24Card></B24PageSection
    >
    <B24PageSection title="Рабочие места">
      <B24PageGrid>
        <B24PageCard
          title="Диспетчер"
          description="Назначает время выезда и передаёт мастеру карточку объекта."
          to="/docs"
        />
        <B24PageCard
          title="Мастер"
          description="Уточняет неисправность, фиксирует работы и материалы."
          to="/blog"
        />
        <B24PageCard
          title="Руководитель участка"
          description="Проверяет статус актов и распределяет новые заявки."
          to="/pricing"
        />
      </B24PageGrid>
    </B24PageSection>
    <B24PageSection
      title="Что оставить следующей смене"
      description="Пример записей по одной заявке в журнале выездного сервиса."
    >
      <B24PageColumns>
        <B24PageCard
          description="Заказчик будет на объекте до 16:00. Код домофона передан мастеру в карточке."
          ><template #footer><B24User name="Анна Корнеева" description="Диспетчер" /></template
        ></B24PageCard>
        <B24PageCard description="Насос заменён. Нужен контрольный звонок после первого запуска системы."
          ><template #footer><B24User name="Виктор Левин" description="Мастер участка" /></template
        ></B24PageCard>
        <B24PageCard
          description="Акт проверен. Следующая смена звонит заказчику утром и отмечает результат в заявке."
          ><template #footer
            ><B24User name="Ирина Соколова" description="Руководитель участка" /></template
        ></B24PageCard>
      </B24PageColumns>
    </B24PageSection>
    <B24Separator />
    <B24PageCTA
      title="Сколько бригад на линии?"
      description="Подберите рабочее пространство для своей команды."
      :links="[{ label: 'Перейти к тарифам', to: '/pricing', color: 'air-primary' }]"
    />
  </main>
</template>
