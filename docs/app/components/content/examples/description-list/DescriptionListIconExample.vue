<script setup lang="ts">
import type { DescriptionListItem } from '@bxshefby/b24ui-nuxt'

const items = ref([
  {
    label: 'Строка 1.1',
    description: 'Описание 1.1',
    icon: 'i-bx24-main-sign'
  },
  {
    label: 'Строка 1.2',
    description: 'Описание 1.2',
    avatar: {
      icon: 'i-bx24-main-person'
    }
  },
  {
    description: 'Описание 1.3',
    icon: 'i-bx24-main-sign'
  }
] satisfies DescriptionListItem[])
</script>

<template>
  <B24DescriptionList
    legend="Информация о кандидате"
    text="Личные данные и заявка."
    :items="items"
  />
</template>
