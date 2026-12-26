<script setup lang="ts">
import { onMounted, ref } from 'vue'

const publicUrl = ref('')
const feedback = ref('')

onMounted(() => {
  // В приложении используйте публичный маршрут нужной записи.
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = 'external-actions'
  publicUrl.value = url.href
})

async function copyLink() {
  feedback.value = ''
  try {
    await navigator.clipboard.writeText(publicUrl.value)
    feedback.value = 'Скопировано'
  } catch {
    feedback.value = 'Скопируйте ссылку вручную из поля ниже'
  }
}
</script>

<template>
  <B24Slideover title="Ссылка на пример" sheet="narrow" @after:leave="feedback = ''">
    <B24Button label="Открыть панель" />

    <template #external-actions>
      <B24Button
        icon="i-bx24-outline-link"
        color="air-primary"
        aria-label="Скопировать ссылку"
        title="Скопировать ссылку"
        @click="copyLink"
      />
      <B24Button
        :to="publicUrl"
        external
        target="_blank"
        rel="noopener noreferrer"
        icon="i-bx24-actions-open-in-30"
        color="air-primary"
        aria-label="Открыть в новой вкладке"
        title="Открыть в новой вкладке"
      />
    </template>

    <template #body>
      <p role="status">
        {{ feedback }}
      </p>
      <B24Input :model-value="publicUrl" readonly aria-label="Публичная ссылка" class="w-full" />
    </template>

    <template #footer="{ close }">
      <B24Button label="Готово" @click="close" />
    </template>
  </B24Slideover>
</template>
