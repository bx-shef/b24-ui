<script setup lang="ts">
import { ref } from 'vue'

const open = ref(false)
const integrations = ref(['Синхронизация заказов'])
const hooks = ref(['Заказы', 'Оплаты'])
const calls = ref(0)

function remove() {
  calls.value++
  integrations.value = []
  hooks.value = []
  open.value = false
}
</script>

<template>
  <main class="screen">
    <section class="panel">
      <h1>Интеграции</h1>
      <p>{{ integrations[0] ?? 'Интеграция удалена' }}</p>
      <output>Интеграций {{ integrations.length }} · Вебхуков {{ hooks.length }} · Подтверждений {{ calls }}</output>
      <B24Modal
        v-model:open="open"
        title="Удалить интеграцию?"
        description="Синхронизация заказов остановится. Оба связанных вебхука будут удалены."
        :confirm="{ label: 'Да, удалить', cancel: 'Отмена', warning: true }"
        @confirm="remove"
      >
        <B24Button v-if="integrations.length" label="Удалить интеграцию" color="air-secondary-no-accent" />
      </B24Modal>
    </section>
  </main>
</template>

<style scoped>
.screen {
  min-height: 100dvh;
  padding: clamp(16px, 5vw, 72px);
  background: linear-gradient(135deg, #eaf5ff, #d9ecef);
}

.panel {
  display: grid;
  justify-items: start;
  gap: 16px;
  max-width: 680px;
  margin: auto;
  padding: 24px;
  background: white;
  border-radius: 20px;
}

h1 {
  font-size: 24px;
  font-weight: 600;
}

output {
  font-size: 14px;
  text-wrap: balance;
  color: #475568;
}
</style>
