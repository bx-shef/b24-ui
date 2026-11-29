<script setup lang="ts">
const toast = useToast()

function showToast() {
  toast.add({
    title: 'Новое сообщение',
    description: 'У вас новое сообщение от Бенджамина.',
    actions: [{
      icon: 'i-bx24-actions-reply',
      label: 'Ответить',
      color: 'air-secondary-accent-2',
      onClick: () => {
        toast.add({ title: 'Ответ отправлен', color: 'air-primary-success' })
      }
    }]
  })
}
</script>

<template>
  <B24Button label="Показать уведомление" @click="showToast" />
</template>
