<script setup lang="ts">
import type { ToastProps } from '@bxshefby/b24ui-nuxt'

const props = defineProps<{
  color: ToastProps['color']
}>()

const toast = useToast()

function showToast() {
  toast.add({
    title: 'Ой! Что-то пошло не так.',
    description: 'Возникла проблема с вашим запросом.',
    icon: 'i-bx24-main-copilot-ai',
    color: props.color
  })
}
</script>

<template>
  <B24Button label="Показать уведомление" @click="showToast" />
</template>
