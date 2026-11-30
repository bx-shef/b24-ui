<template>
  <main>
    <B24PageHero
      title="Справочник управляющего кофейней"
      description="Регламенты открытия смены, приёмки поставки и передачи кассы для команды кофейни."
      orientation="horizontal"
      :links="[
        { to: '/guide/start', label: 'Открыть регламент смены', color: 'air-primary' },
        { to: '/guide/content', label: 'Приёмка поставки', color: 'air-secondary' }
      ]"
      ><B24PageCard title="Перед открытием" description="Регламент старшего смены"
        ><ol class="list-decimal ps-5">
          <li>Подготовьте кассу и кофемашину.</li>
          <li>Примите молоко и расходные материалы.</li>
          <li>Назначьте ответственных за бар и зал.</li>
        </ol></B24PageCard
      ></B24PageHero
    >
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
