<script setup lang="ts">
import { ref } from 'vue'

const wizard = ref(false)
const failed = ref(false)
const draft = ref('Мой сервер')
const attempts = ref(0)

function connect() {
  if (failed.value || !wizard.value) return
  // Local demonstration only. The second explicit attempt succeeds.
  attempts.value++
  if (attempts.value === 1) {
    failed.value = true
  } else {
    wizard.value = false
  }
}
</script>

<template>
  <B24Slideover v-model:open="wizard" title="Подключение сервера" @after:leave="attempts = 0">
    <B24Button label="Настроить подключение" />
    <template #body>
      <B24FormField label="Название">
        <B24Input v-model="draft" />
      </B24FormField>
      <B24Button class="mt-4" color="air-primary" :label="attempts ? 'Повторить' : 'Подключить'" @click="connect" />
      <B24PromoModal
        v-model:open="failed"
        variant="error"
        title="Не удалось подключиться"
        description="Попробуйте позже. Черновик остался в мастере."
        :actions="[{ label: 'Понятно', color: 'air-primary' }]"
      />
    </template>
  </B24Slideover>
</template>
