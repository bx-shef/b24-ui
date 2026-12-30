<script setup lang="ts">
const streaming = ref(false)
const code = computed(() => streaming.value ? 'const total = ' : 'const total = invoices.reduce(\n  (sum, item) => sum + item.amount,\n  0\n)')
</script>

<template>
  <div class="grid w-full max-w-lg min-w-0 gap-3">
    <B24CopyBlock :text="code" :streaming="streaming" filename="total.js" label="Копировать код" />
    <B24Button
      class="justify-self-start"
      :label="streaming ? 'Завершить ответ' : 'Начать заново'"
      @click="streaming = !streaming"
    />
  </div>
</template>
