<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ChatTurnStatus, ChatTurnStep } from '@bxshefby/b24ui-nuxt'

const status = ref<ChatTurnStatus>('running')
const open = ref(true)
const steps = computed<ChatTurnStep[]>(() => [
  { id: 'crm', label: 'Find deals', status: 'completed', detail: '12 deals closed this month.' },
  { id: 'report', label: 'Compare revenue', status: status.value, detail: 'Compare the totals for May and June.' }
])
</script>

<template>
  <PlaygroundPage>
    <section class="grid w-full max-w-lg min-w-0 mx-auto gap-5 p-2" data-demo="turn">
      <div class="justify-self-end rounded-2xl bg-elevated px-4 py-3 text-sm">How did sales change in June?</div>
      <B24ChatTurn
        v-model:open="open"
        :status="status"
        :metadata="{ duration: 12 }"
        :steps="steps"
        reasoning="Checking closed deals for both months."
        stoppable
        @stop="status = 'stopped'"
      >
        <template #leading>
          <B24Avatar text="AI" size="sm" />
        </template>
        June sales reached <strong>€48,000</strong> across 12 deals.
        <span v-if="status === 'completed'"> That’s 20% higher than in May.</span>
        <p v-if="status === 'error'" class="mt-2 text-sm text-description">
          May’s figures are unavailable. Try again later.
        </p>
      </B24ChatTurn>
      <div class="flex flex-wrap gap-2 border-t border-default pt-4">
        <B24Button label="Start" size="sm" @click="status = 'running'" />
        <B24Button label="Complete" size="sm" @click="status = 'completed'" />
        <B24Button label="Simulate error" size="sm" @click="status = 'error'" />
      </div>
    </section>
  </PlaygroundPage>
</template>
