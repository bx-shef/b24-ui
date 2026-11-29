<script setup lang="ts">
import type { PageCardGroupItem } from '@bxshefby/b24ui-nuxt'

const items: PageCardGroupItem[] = [
  {
    value: 'callback',
    avatar: { color: 'air-primary-success', icon: 'i-bx24-main-telephony-handset-1' },
    label: 'Обратный звонок',
    description: 'Записать номер телефона и начать обратный звонок'
  },
  {
    value: 'contacts',
    avatar: { color: 'air-primary-copilot', icon: 'i-bx24-main-mail' },
    label: 'Контактные данные',
    description: 'Собрать телефон, email и имя клиента'
  },
  {
    value: 'feedback',
    avatar: { color: 'air-primary-warning', icon: 'i-bx24-main-feedback' },
    label: 'Обратная связь',
    description: 'Сбор отзывов клиентов'
  }
]

const value = ref('contacts')
</script>

<template>
  <B24PageCardGroup
    v-model="value"
    :items="items"
    color="air-primary-copilot"
    columns="3"
    category-key=""
  />
</template>
