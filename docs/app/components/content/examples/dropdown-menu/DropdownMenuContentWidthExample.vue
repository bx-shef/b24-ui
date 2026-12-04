<script setup lang="ts">
import type { DropdownMenuItem } from '@bxshefby/b24ui-nuxt'

const items: DropdownMenuItem[][] = [
  [
    {
      label: 'Просмотр',
      icon: 'i-bx24-main-opened-eye'
    },
    {
      label: 'Копировать',
      icon: 'i-bx24-actions-copy-plates'
    },
    {
      label: 'Изменить',
      icon: 'i-bx24-actions-pencil-draw'
    }
  ],
  [
    {
      label: 'Удалить',
      color: 'air-primary-alert' as const,
      icon: 'i-bx24-main-trash-bin'
    }
  ]
]
</script>

<template>
  <B24DropdownMenu :items="items" :b24ui="{ content: 'w-(--reka-dropdown-menu-trigger-width)', viewport: 'min-w-(--reka-dropdown-menu-trigger-width) w-(--reka-dropdown-menu-trigger-width)' }">
    <B24Button
      label="Открыть"
      class="w-46"
      block
      icon="i-bx24-outline-hamburger-menu"
    />
  </B24DropdownMenu>
</template>
