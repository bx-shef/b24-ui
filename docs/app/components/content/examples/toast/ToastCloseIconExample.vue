<script setup lang="ts">
const toast = useToast()

function showToast() {
  toast.add({
    title: 'Ой! Что-то пошло не так.',
    description: 'Возникла проблема с вашим запросом.',
    closeIcon: 'i-bx24-actions-arrow-to-the-right'
  })
}
</script>

<template>
  <B24Button label="Показать уведомление" @click="showToast" />
</template>
