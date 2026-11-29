<script setup lang="ts">
import type { DropdownMenuItem } from '@bxshefby/b24ui-nuxt'

const items: DropdownMenuItem[] = [
  {
    label: 'Мой аккаунт',
    avatar: { src: '/b24ui/avatar/employee.png', loading: 'lazy' as const }
  },
  {
    label: 'Профиль',
    icon: 'i-bx24-main-person',
    children: [
      {
        label: 'Оплата',
        icon: 'i-bx24-main-credit-debit-card'
      },
      {
        label: 'Настройки',
        icon: 'i-bx24-actions-settings-2'
      }
    ]
  },
  {
    label: 'Новая команда',
    icon: 'i-bx24-main-circle-plus'
  }
]
</script>

<template>
  <B24FieldGroup>
    <B24Button label="Настройки" />

    <B24DropdownMenu :items="items" :content="{ align: 'end' }">
      <B24Button
        icon="i-bx24-outline-more-m"
      />
    </B24DropdownMenu>
  </B24FieldGroup>
</template>
