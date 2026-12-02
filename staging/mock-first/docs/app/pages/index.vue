<script setup lang="ts">
const checks = reactive([
  { label: 'Сверить кассу', done: false },
  { label: 'Проверить кофемашину', done: false },
  { label: 'Назначить ответственных', done: false }
])
const completed = computed(() => checks.filter((item) => item.done).length)
</script>
<template>
  <main>
    <B24PageHero
      class="guide-hero"
      headline="База знаний команды"
      :b24ui="{
        container: 'py-10 sm:py-14 lg:py-20 gap-8',
        title: 'text-5xl sm:text-6xl lg:text-7xl tracking-tight'
      }"
      title="Справочник управляющего кофейней"
      description="Старший бариста сверяет кассу и оборудование перед открытием, принимает поставку и передаёт незакрытые задачи следующей смене."
      orientation="horizontal"
      :links="[
        { to: '/guide/start', label: 'Открыть регламент смены', color: 'air-primary' },
        { to: '/guide/content', label: 'Приёмка поставки', color: 'air-secondary' }
      ]"
    >
      <B24Card class="shift-checklist">
        <header>
          <p>Открытие кофейни</p>
          <h2>Перед первой чашкой</h2>
        </header>
        <div v-for="item in checks" :key="item.label" class="shift-check">
          <B24Checkbox
            v-model="item.done"
            :label="item.label"
            @change="trackAction('checklist_change')"
          />
        </div>
        <p aria-live="polite" class="shift-count">Готово {{ completed }} из {{ checks.length }}</p>
      </B24Card>
    </B24PageHero>
    <B24PageSection
      title="Регламенты кофейни"
      description="Выберите задачу, которую выполняет команда сейчас."
    >
      <B24PageGrid>
        <B24PageCard
          title="Открытие смены"
          description="Касса, оборудование и готовность команды."
          to="/guide/start"
        />
        <B24PageCard
          title="Приёмка поставки"
          description="Количество, сроки и расхождения в накладной."
          to="/guide/content"
        />
        <B24PageCard
          title="Передача смены"
          description="Остатки, задачи и ответственный за следующий шаг."
          to="/guide/handover"
        /> </B24PageGrid
    ></B24PageSection>
    <B24PageSection
      orientation="horizontal"
      title="Поставка во время смены"
      description="Бариста принимает заказ у стойки. Старший смены сверяет накладную, пока продукты ещё у курьера."
      :links="[{ label: 'Порядок приёмки', to: '/guide/content', color: 'air-secondary' }]"
    >
      <B24PageCard
        title="Что сверить в накладной"
        description="Количество упаковок, срок годности и температуру хранения. Зафиксируйте расхождения до подписания."
      />
    </B24PageSection>
    <B24PageSection
      title="Что передать следующей смене?"
      description="Запишите остатки, незакрытые задачи и имя ответственного."
      :links="[{ label: 'Открыть порядок передачи', to: '/guide/handover', color: 'air-primary' }]"
    />
  </main>
</template>
