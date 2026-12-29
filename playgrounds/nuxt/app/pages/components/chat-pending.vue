<script setup lang="ts">
import { ref, onMounted } from 'vue'

const startedAt = ref<number>()
const waiting = ref(true)
function start() {
  startedAt.value = Date.now()
  waiting.value = true
}
onMounted(start)
</script>

<template>
  <PlaygroundPage>
    <section class="grid w-full max-w-lg min-w-0 mx-auto gap-5 p-2" data-demo="pending">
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
  </PlaygroundPage>
</template>
