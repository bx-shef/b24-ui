<script setup lang="ts">
const message = ref('За июнь оплачено 12 счетов.\n  Осталось оплатить 3 счёта.')
</script>

<template>
  <div class="grid w-full max-w-lg min-w-0 gap-3">
    <B24Textarea v-model="message" aria-label="Ответ помощника" :rows="3" class="w-full" />
    <B24CopyButton :text="message" label="Копировать ответ" class="justify-self-start" />
  </div>
</template>
