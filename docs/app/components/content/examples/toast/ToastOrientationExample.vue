<script setup lang="ts">
const toast = useToast()

const props = defineProps<{
  orientation: 'horizontal' | 'vertical'
}>()

function showToast() {
  toast.add({
    title: 'Ой! Что-то пошло не так.',
    orientation: props.orientation,
    actions: [{
      icon: 'i-bx24-crm-refresh-9',
      label: 'Повторить',
      color: 'air-secondary-accent-2',
      onClick: (e) => {
        e?.stopPropagation()
      }
    }]
  })
}
</script>

<template>
  <B24Button label="Показать уведомление" @click="showToast" />
</template>
