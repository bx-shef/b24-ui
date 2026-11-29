<script setup lang="ts">
const toast = useToast()

function addToCalendar() {
  const eventDate = new Date(Date.now() + Math.random() * 31536000000)
  const formattedDate = eventDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  toast.add({
    title: 'Событие добавлено в календарь',
    description: `Это событие запланировано на ${formattedDate}.`,
    icon: 'i-bx24-outline-calendar-with-slots'
  })
}
</script>

<template>
  <B24Button label="Добавить в календарь" icon="i-bx24-outline-plus-l" @click="addToCalendar" />
</template>
