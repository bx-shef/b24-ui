<script setup lang="ts">
import type { ChatApprovalAction } from '@bxshefby/b24ui-nuxt'

const request = ref(1)
const decision = ref<'approved' | 'rejected'>()
const actions = ref<ChatApprovalAction[]>([])
function reset() {
  request.value++
  decision.value = undefined
  actions.value = ['104', '105'].map(id => ({
    id,
    title: 'Перенести доставку заказа №' + id,
    fields: [{ label: 'Дата', before: '14 июня', after: '16 июня' }]
  }))
}
reset()

function approve() {
  decision.value = 'approved'
  actions.value[0]!.status = 'running'
}
function complete() {
  actions.value[0]!.status = 'success'
  actions.value[1]!.status = 'rejected'
  actions.value[1]!.result = 'Заказ уже отправлен'
}
</script>

<template>
  <div class="grid w-full max-w-lg gap-3">
    <B24ChatApproval
      :approval-id="String(request)"
      :actions="actions"
      :decision="decision"
      @approve="approve"
      @reject="decision = 'rejected'"
    />
    <B24Button v-if="actions[0]?.status === 'running'" label="Показать результаты" @click="complete" />
    <B24Button label="Начать заново" color="air-secondary-no-accent" @click="reset" />
  </div>
</template>
