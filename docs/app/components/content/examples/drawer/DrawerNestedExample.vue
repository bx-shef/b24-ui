<script setup lang="ts">
const b24ui = { container: 'max-w-xl mx-auto', footer: 'flex-row justify-end' }
</script>

<template>
  <B24Drawer title="Детали заказа" description="Откройте сведения о доставке поверх этой шторки." :b24ui="b24ui" close>
    <B24Button label="Открыть заказ" color="air-primary" />

    <template #body>
      <Placeholder class="h-48" />
    </template>

    <template #footer>
      <B24Drawer title="Доставка" description="Шторка заказа остаётся открытой под этой." :b24ui="b24ui" close>
        <B24Button label="Открыть доставку" color="air-primary" />

        <template #body>
          <Placeholder class="h-48" />
        </template>

        <template #footer>
          <B24Drawer title="Адрес" description="Закройте шторку, чтобы вернуться к доставке." :b24ui="b24ui" close>
            <B24Button label="Показать адрес" color="air-primary" />

            <template #body>
              <Placeholder class="h-48" />
            </template>
          </B24Drawer>
        </template>
      </B24Drawer>
    </template>
  </B24Drawer>
</template>
