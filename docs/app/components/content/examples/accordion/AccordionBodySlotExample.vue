<script setup lang="ts">
import type { AccordionItem } from '@bxshefby/b24ui-nuxt'

const items: AccordionItem[] = [
  {
    label: 'Начало работы с Битрикс24',
    icon: 'i-bx24-outline-smart-activity'
  },
  {
    label: 'Основные возможности Битрикс24',
    icon: 'i-bx24-outline-feedback'
  },
  {
    label: 'Тарифы облачного Битрикс24',
    icon: 'i-bx24-outline-rocket'
  }
]
</script>

<template>
  <B24Accordion :items="items">
    <template #body="{ item }">
      Это панель <b>{{ item.label }}</b>.
    </template>
  </B24Accordion>
</template>
