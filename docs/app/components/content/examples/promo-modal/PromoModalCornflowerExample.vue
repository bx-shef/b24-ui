<template>
  <B24PromoModal
    title="Звонок завершён"
    subtitle="Помощник подготовил резюме"
    description="Проверьте договорённости перед сохранением в карточке клиента."
    :actions="[
      { label: 'Посмотреть резюме', color: 'air-primary' },
      { label: 'Позже', color: 'air-tertiary-no-accent' }
    ]"
  >
    <B24Button label="Посмотреть анимацию василька" color="air-primary" />
  </B24PromoModal>
</template>
