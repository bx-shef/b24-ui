<script setup lang="ts">
const toast = useToast()

function showToast() {
  toast.add({
    title: h('span', {}, [
      'Элемент ',
      h('span', { class: 'text-(--ui-color-accent-main-primary) font-bold' }, '#15'),
      ' удалён'
    ]),
    description: h('span', {}, [
      'Вы успешно удалили элемент из своего ',
      h('span', { class: 'font-bold' }, 'аккаунта'),
      '.'
    ]),
    icon: 'i-bx24-solid-trashcan'
  })
}
</script>

<template>
  <B24Button label="Показать уведомление" @click="showToast" />
</template>
