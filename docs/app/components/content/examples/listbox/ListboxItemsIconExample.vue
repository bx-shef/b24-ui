<script setup lang="ts">
import type { ListboxItem } from '@bxshefby/b24ui-nuxt'

const items = ref<ListboxItem[]>([
  {
    label: 'Бэклог',
    icon: 'i-bx24-outline-info-circle',
    value: 'backlog'
  },
  {
    label: 'К выполнению',
    icon: 'i-bx24-outline-circle-plus',
    value: 'todo'
  },
  {
    label: 'В работе',
    icon: 'i-bx24-main-sync-circle',
    value: 'in_progress'
  },
  {
    label: 'Готово',
    icon: 'i-bx24-outline-circle-check',
    value: 'done'
  }
])
</script>

<template>
  <B24Listbox :items="items" class="w-full" />
</template>
