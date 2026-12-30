<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { ChatTurnStatus, ChatTurnStep } from '@bxshefby/b24ui-nuxt'
import ApprovalDemo from '../../components/ApprovalDemo.vue'
import FindDemo from '../../components/FindDemo.vue'
import CopyDemo from '../../components/CopyDemo.vue'
import PartsDemo from '../../components/PartsDemo.vue'
import FunnelDemo from '../../components/FunnelDemo.vue'
import AskDemo from '../../components/AskDemo.vue'

const demo = ref('')
const pending = ref(false)
const waiting = ref(true)
function start() {
  startedAt.value = Date.now()
  waiting.value = true
}

const status = ref<ChatTurnStatus>('running')
const open = ref(true)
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

function switchDemo() {
  demo.value = ''
  pending.value = !pending.value
  if (pending.value) start()
  else change('running')
}

const steps = computed<ChatTurnStep[]>(() => [
  { id: 'crm', label: 'Find deals', status: 'completed', detail: '12 deals closed this month.' },
  { id: 'report', label: 'Compare revenue', status: status.value, detail: 'Compare the totals for May and June.' }
])
</script>

<template>
  <PlaygroundPage>
    <div class="w-full flex flex-wrap gap-2 justify-center">
      <B24Button
        :label="pending ? 'Show ChatTurn' : 'Show ChatPending'"
        @click="switchDemo"
      />
      <B24Button
        v-for="item in ['Ask', 'Approval', 'Find', 'Copy', 'Parts', 'Funnel']"
        :key="item"
        :label="item"
        :aria-pressed="demo === item"
        :color="demo === item ? 'air-primary' : 'air-secondary-no-accent'"
        @click="demo = demo === item ? '' : item"
      />
    </div>
    <AskDemo v-if="demo === 'Ask'" />
    <ApprovalDemo v-else-if="demo === 'Approval'" />
    <FindDemo v-else-if="demo === 'Find'" />
    <CopyDemo v-else-if="demo === 'Copy'" />
    <PartsDemo v-else-if="demo === 'Parts'" />
    <FunnelDemo v-else-if="demo === 'Funnel'" />
    <section v-else-if="pending" class="grid w-full max-w-lg min-w-0 mx-auto gap-5 p-2" data-demo="pending">
      <div class="justify-self-end rounded-2xl bg-elevated px-4 py-3 text-sm">Summarize this month’s sales.</div>
      <B24ChatPending v-if="waiting" label="Looking up sales" :metadata="{ startedAt }" stoppable @stop="waiting = false">
        <template #leading>
          <B24Avatar text="AI" size="sm" />
        </template>
      </B24ChatPending>
      <div v-else class="flex items-center justify-between gap-2">
        <span role="status">Request stopped</span>
        <B24Button label="Try again" @click="start" />
      </div>
    </section>
    <section v-else class="grid w-full max-w-lg min-w-0 mx-auto gap-5 p-2" data-demo="turn">
      <div class="justify-self-end rounded-2xl bg-elevated px-4 py-3 text-sm">How did sales change in June?</div>
      <B24ChatTurn
        v-model:open="open"
        :status="status"
        :metadata="{ startedAt, duration }"
        :steps="steps"
        reasoning="Checking closed deals for both months."
        stoppable
        @stop="change('stopped')"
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
        <B24Button label="Start" size="sm" @click="change('running')" />
        <B24Button label="Complete" size="sm" @click="change('completed')" />
        <B24Button label="Simulate error" size="sm" @click="change('error')" />
      </div>
    </section>
  </PlaygroundPage>
</template>
