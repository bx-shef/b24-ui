<script setup lang="ts">
import { computed, ref } from 'vue'

const summary = '12 invoices paid in June.'
const streaming = ref(false)
const code = computed(() => streaming.value ? 'const total = ' : 'const total = invoices.reduce(\n  (sum, item) => sum + item.amount,\n  0\n)')
</script>

<template>
  <section class="grid w-full max-w-lg min-w-0 mx-auto gap-4" data-demo="copy">
    <div class="justify-self-end rounded-2xl bg-elevated px-4 py-3 text-sm">How do I calculate the total?</div>
    <div class="flex items-center justify-between flex-wrap gap-2">
      <p>{{ summary }}</p>
      <B24CopyButton :text="summary" label="Copy summary" icon-only />
    </div>
    <B24CopyBlock :text="code" :streaming="streaming" filename="total.js" label="Copy code" />
    <B24Button
      class="justify-self-start min-h-11"
      :label="streaming ? 'Finish stream' : 'Start stream'"
      @click="streaming = !streaming"
    />
  </section>
</template>
