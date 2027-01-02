<template>
  <div class="grid w-full gap-3 sm:grid-cols-2">
    <B24Card title="Счёт № 41">Ожидает оплаты</B24Card>
    <div data-theme="paid" class="grid">
      <B24Card title="Счёт № 42">Оплачен</B24Card>
    </div>
  </div>
</template>

<style scoped>
[data-theme="paid"] {
  --ui-color-design-outline-bg: var(--ui-color-design-tinted-success-bg);
  --ui-color-design-outline-stroke: var(--ui-color-design-outline-success-stroke);
}
</style>
