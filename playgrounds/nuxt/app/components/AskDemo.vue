<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ChatAskOutput, ChatAskQuestion } from '@bxshefby/b24ui-nuxt'

const request = ref(1)
const multiple = ref(false)
const output = ref<ChatAskOutput>()
const expiresAt = ref(Date.now() + 300000)
const questions = computed<ChatAskQuestion[]>(() => [{
  question: multiple.value ? 'Which metrics should I include?' : 'Which period should I compare?',
  multiSelect: multiple.value,
  options: multiple.value
    ? [{ label: 'Revenue' }, { label: 'Closed deals' }, { label: 'Average deal size' }]
    : [{ label: 'Last week', description: 'Compare with the previous week' }, { label: 'Last month', description: 'Compare with the previous month' }]
}])

function reset(multi: boolean, seconds = 300) {
  request.value++
  multiple.value = multi
  expiresAt.value = Date.now() + seconds * 1000
  output.value = undefined
}
function restore() {
  reset(false, -1)
  output.value = { answers: [{ selected: ['Last month'] }] }
}
</script>

<template>
  <section class="grid w-full max-w-lg min-w-0 mx-auto gap-4" data-demo="ask">
    <div class="justify-self-end rounded-2xl bg-elevated px-4 py-3 text-sm">Prepare a sales report.</div>
    <B24ChatAsk
      :request-id="String(request)"
      :questions="questions"
      :expires-at="expiresAt"
      :output="output"
      @submit="output = $event"
    />
    <div class="flex flex-wrap gap-2">
      <B24Button label="Single" @click="reset(false)" />
      <B24Button label="Multiple" @click="reset(true)" />
      <B24Button label="Restore" @click="restore" />
      <B24Button label="Expire" @click="reset(false, 2)" />
    </div>
  </section>
</template>
