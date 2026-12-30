<script setup lang="ts">
import type { ChatAskOutput, ChatAskQuestion } from '@bxshefby/b24ui-nuxt'

const questions: ChatAskQuestion[] = [
  {
    question: 'За какой период собрать отчёт?',
    options: [{ label: 'За неделю' }, { label: 'За месяц' }]
  },
  {
    question: 'Какие показатели включить?',
    multiSelect: true,
    options: [{ label: 'Выручка' }, { label: 'Количество сделок' }]
  }
]
const request = ref(0)
const output = ref<ChatAskOutput>()
const expiresAt = ref<number>()

function restart() {
  request.value++
  output.value = undefined
  expiresAt.value = Date.now() + 120000
}
onMounted(restart)
</script>

<template>
  <div class="grid w-full max-w-lg gap-3">
    <B24ChatAsk
      :request-id="String(request)"
      :questions="questions"
      :expires-at="expiresAt"
      :output="output"
      @submit="output = $event"
    />
    <B24Button label="Начать заново" color="air-secondary-no-accent" class="justify-self-start" @click="restart" />
  </div>
</template>
