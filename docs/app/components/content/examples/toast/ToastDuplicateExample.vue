<script setup lang="ts">
const toast = useToast()

function showToast() {
  toast.add({
    id: 'copy',
    title: 'Скопировано в буфер обмена',
    icon: 'i-bx24-outline-circle-cross',
    duration: 0
  })
}
</script>

<template>
  <B24Button label="Показать уведомление" @click="showToast" />
</template>
