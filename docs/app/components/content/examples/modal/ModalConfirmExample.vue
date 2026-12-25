<script setup lang="ts">
import { ref } from 'vue'

const open = ref(false)
const pending = ref(false)
const failed = ref(false)

async function confirm() {
  if (pending.value) return
  pending.value = true
  const retry = failed.value
  failed.value = false
  try {
    // Локальная демонстрация ошибки при первой попытке и успешного повтора.
    await new Promise(resolve => setTimeout(resolve, 800))
    if (!retry) throw new Error('Demo')
    open.value = false
  } catch {
    failed.value = true
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <B24Modal
    v-model:open="open"
    title="Удалить интеграцию?"
    description="Интеграция перестанет работать. Связанные с ней вебхуки будут удалены."
    :confirm="{ label: 'Да, удалить', cancel: 'Отмена', warning: true, loading: pending }"
    @confirm="confirm"
  >
    <B24Button label="Проверить подтверждение" @click="failed = false" />

    <template #body>
      <p v-if="failed" role="alert" class="mt-3">
        Не удалось удалить интеграцию. Попробуйте ещё раз.
      </p>
    </template>
  </B24Modal>
</template>
