<script setup lang="ts">
const open = ref(false)
const toast = useToast()
</script>

<template>
  <B24PromoModal
    v-model:open="open"
    title="Итоги встречи готовы"
    subtitle="Осталось проверить задачи"
    description="Помощник собрал договорённости и предложил ответственных. Проверьте список перед отправкой команде."
    primary-label="Проверить задачи"
    secondary-label="Позже"
    @primary="toast.add({ title: 'Открываем список задач' })"
  >
    <B24Button label="Показать итоги встречи" color="air-primary" />
  </B24PromoModal>
</template>
