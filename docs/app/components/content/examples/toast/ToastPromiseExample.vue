<script setup lang="ts">
const toast = useToast()

function upload() {
  return new Promise<string>(resolve => setTimeout(() => resolve('report.pdf'), 2000))
}

function showToast() {
  toast.promise(upload(), {
    loading: { title: 'Загрузка файла...', description: 'Файл загружается.' },
    success: name => ({
      title: 'Файл загружен!',
      description: `Файл ${name} успешно загружен.`,
      icon: 'i-bx24-outline-check-l',
      color: 'air-primary-success'
    }),
    error: {
      title: 'Не удалось загрузить',
      description: 'Что-то пошло не так, попробуйте ещё раз.',
      icon: 'i-bx24-outline-cross-m',
      color: 'air-primary-alert'
    }
  })
}
</script>

<template>
  <B24Button label="Показать уведомление" @click="showToast" />
</template>
