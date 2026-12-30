<script setup lang="ts">
const startedAt = ref<number>()
const waiting = ref(true)

function start() {
  startedAt.value = Date.now()
  waiting.value = true
}
onMounted(start)
</script>

<template>
  <div class="w-full max-w-lg min-w-0">
    <B24ChatPending v-if="waiting" label="Ищу сделки" :metadata="{ startedAt }" stoppable @stop="waiting = false">
      <template #leading>
        <B24Avatar text="AI" size="sm" />
      </template>
    </B24ChatPending>
    <B24Button v-else label="Повторить запрос" @click="start" />
  </div>
</template>
