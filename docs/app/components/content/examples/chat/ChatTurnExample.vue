<script setup lang="ts">
import type { ChatTurnStep, ChatTurnStatus } from '@bxshefby/b24ui-nuxt'

const status = ref<ChatTurnStatus>('running')
const startedAt = ref<number>()
const duration = ref<number>()
onMounted(() => {
  startedAt.value = Date.now()
})

function change(next: ChatTurnStatus) {
  if (next === 'running') {
    startedAt.value = Date.now()
    duration.value = undefined
  } else if (startedAt.value != null && duration.value == null) {
    duration.value = Math.floor((Date.now() - startedAt.value) / 1000)
  }
  status.value = next
}

const steps = computed<ChatTurnStep[]>(() => [
  { id: 'deals', label: 'Поиск сделок', status: 'completed', detail: 'В июне закрыто 12 сделок.' },
  { id: 'sales', label: 'Сравнение выручки', status: status.value }
])
</script>

<template>
  <div class="grid w-full max-w-lg min-w-0 gap-4">
    <B24ChatTurn
      :status="status"
      :steps="steps"
      :metadata="{ startedAt, duration }"
      reasoning="Сопоставляю результаты мая и июня."
      default-open
      stoppable
      @stop="change('stopped')"
    >
      <template #leading>
        <B24Avatar text="AI" size="sm" />
      </template>
      В июне закрыто 12 сделок на 48 000 евро.
      <span v-if="status === 'completed'"> Это на 20% больше, чем в мае.</span>
      <span v-if="status === 'error'"> Данные за май недоступны.</span>
    </B24ChatTurn>
    <div class="flex flex-wrap gap-2">
      <B24Button label="Начать" size="sm" @click="change('running')" />
      <B24Button label="Завершить" size="sm" @click="change('completed')" />
      <B24Button label="Показать ошибку" size="sm" @click="change('error')" />
    </div>
  </div>
</template>
