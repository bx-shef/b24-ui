<script setup lang="ts">
const toast = useToast()

function showToast() {
  toast.add({
    title: 'Ой! Что-то пошло не так.',
    description: 'Возникла проблема с вашим запросом.',
    icon: 'i-bx24-main-copilot-ai',
    progress: false
  })
}
</script>

<template>
  <B24Button label="Показать уведомление" @click="showToast" />
</template>
