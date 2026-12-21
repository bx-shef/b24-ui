<template>
  <B24PromoModal
    title="Итоги встречи готовы"
    subtitle="Осталось проверить задачи"
    description="Помощник собрал договорённости и предложил ответственных. Проверьте список перед отправкой команде."
    :actions="[
      { label: 'Проверить задачи', color: 'air-primary' },
      { label: 'Позже', color: 'air-tertiary-no-accent' }
    ]"
  >
    <B24Button label="Показать итоги встречи" color="air-primary" />
  </B24PromoModal>
</template>
