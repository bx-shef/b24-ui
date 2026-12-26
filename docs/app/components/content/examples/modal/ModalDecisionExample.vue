<script setup lang="ts">
import { ref } from 'vue'

type Choice = 'confirm' | 'alternative'
const open = ref(false)
const loading = ref<Choice | false>(false)
const error = ref('')
const result = ref('')

async function choose(choice: Choice) {
  if (loading.value) return
  const retry = !!error.value
  loading.value = choice
  error.value = ''
  try {
    // Локальная демонстрация. Первая попытка завершается ошибкой.
    await new Promise(resolve => setTimeout(resolve, 900))
    if (!retry) throw new Error('Demo')
    result.value = choice === 'confirm' ? 'Копия сохранена' : 'Рабочая область закрыта без копии'
    open.value = false
  } catch {
    error.value = 'Не удалось закрыть рабочую область. Повторите попытку.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <B24Modal
    v-model:open="open"
    title="Закрыть рабочую область?"
    description="Участники потеряют доступ к материалам проекта. Выберите, что сделать с черновиками."
    :confirm="{
      warning: true,
      actions: [
        { key: 'confirm', label: 'Сохранить копию и закрыть' },
        { key: 'alternative', label: 'Закрыть без копии' },
        { key: 'cancel', label: 'Отмена' }
      ],
      loading,
      error
    }"
    @confirm="choose('confirm')"
    @alternative="choose('alternative')"
  >
    <B24Button label="Закрыть рабочую область" @click="error = ''" />

    <template #risk>
      <h3 class="font-semibold">
        В проекте остались неопубликованные материалы
      </h3>
      <p>В общей папке есть три черновика. После закрытия восстановить их можно будет только из сохранённой копии.</p>
      <p>Если коллегам нужно закончить работу, выберите «Отмена» и вернитесь к проекту позже.</p>
      <a href="https://b24-ui.bx-shef.by/docs/components/modal/#confirm" target="_blank" rel="noopener noreferrer">
        Как работает подтверждение (в новой вкладке)
      </a>
    </template>
  </B24Modal>
  <p role="status">
    {{ result }}
  </p>
</template>
