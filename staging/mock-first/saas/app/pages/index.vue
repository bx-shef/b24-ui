<template>
  <main>
    <B24PageHero
      title="Диспетчерская выездного сервиса"
      description="Рабочее пространство сервисной компании: сравните варианты для одной бригады и сети участков."
      :links="[
        { to: '/pricing', label: 'Сравнить варианты', color: 'air-primary' },
        { to: '/docs', label: 'Как начать работу', color: 'air-secondary' }
      ]"
    />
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
    <B24PageCTA
      title="Сколько бригад на линии?"
      description="Подберите рабочее пространство для своей команды."
      :links="[{ label: 'Перейти к тарифам', to: '/pricing', color: 'air-primary' }]"
    />
  </main>
</template>
