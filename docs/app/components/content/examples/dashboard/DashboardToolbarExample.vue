<script setup lang="ts">
import type { NavigationMenuItem } from '@bxshefby/b24ui-nuxt'

const items: NavigationMenuItem[][] = [
  [
    {
      label: 'Общие',
      icon: 'i-bx24-common-b24-user',
      active: true
    },
    {
      label: 'Участники',
      icon: 'i-bx24-common-b24-user-group'
    },
    {
      label: 'Уведомления',
      icon: 'i-bx24-main-bell-1'
    }
  ],
  [
    {
      label: 'Документация',
      icon: 'i-bx24-main-open-book',
      to: 'https://b24-ui.bx-shef.by/',
      target: '_blank'
    },
    {
      label: 'Помощь и обратная связь',
      icon: 'i-bx24-outline-info-circle',
      to: 'https://github.com/bx-shef/b24-ui',
      target: '_blank'
    }
  ]
]
</script>

<template>
  <B24DashboardToolbar>
    <B24NavigationMenu :items="items" highlight class="flex-1" />
  </B24DashboardToolbar>
</template>
