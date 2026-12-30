<script setup lang="ts">
const message = ref('За июнь оплачено 12 счетов.')
</script>

<template>
  <div class="flex w-full max-w-lg flex-wrap items-center justify-between gap-3">
    <B24Input v-model="message" aria-label="Ответ помощника" class="min-w-0 grow" />
    <B24CopyButton :text="message" label="Копировать ответ" />
  </div>
</template>
