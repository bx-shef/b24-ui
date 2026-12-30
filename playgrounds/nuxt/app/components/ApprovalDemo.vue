<script setup lang="ts">
import { ref } from 'vue'
import type { ChatApprovalAction } from '@bxshefby/b24ui-nuxt'

function makeActions(count: number): ChatApprovalAction[] {
  return Array.from({ length: count }, (_, index) => ({
    id: String(104 + index),
    title: 'Update order #' + (104 + index),
    fields: [
      { label: 'Delivery', before: '14 June', after: '16 June' },
      { label: 'Priority', before: 'Normal', after: 'High' }
    ]
  }))
}
const request = ref(1)
const actions = ref(makeActions(1))
const expiresAt = ref<number>()
const decision = ref<'approved' | 'rejected'>()
function reset(count: number, expire = false) {
  request.value++
  decision.value = undefined
  actions.value = makeActions(count)
  expiresAt.value = expire ? Date.now() + 2000 : undefined
}
function run() {
  decision.value = 'approved'
  actions.value[0]!.status = 'running'
}
function complete() {
  actions.value.forEach((row, i) => {
    row.status = i === 1 ? 'rejected' : 'success'
    row.result = i === 1 ? 'Order already shipped' : 'Delivery rescheduled'
  })
}
</script>

<template>
  <section data-demo="approval" class="mx-auto grid w-full max-w-lg min-w-0 gap-3">
    <div class="flex flex-wrap gap-2">
      <B24Button label="Single" @click="reset(1)" />
      <B24Button label="Batch" @click="reset(2)" />
      <B24Button label="50" @click="reset(50)" />
      <B24Button label="Expire" @click="reset(1, true)" />
    </div>
    <B24ChatApproval
      :approval-id="String(request)"
      :actions="actions"
      :decision="decision"
      :expires-at="expiresAt"
      @approve="run"
      @reject="decision = 'rejected'"
    />
    <B24Button v-if="actions[0]?.status === 'running'" label="Show results" @click="complete" />
  </section>
</template>
