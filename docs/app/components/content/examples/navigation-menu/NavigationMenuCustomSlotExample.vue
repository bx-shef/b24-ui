<script setup lang="ts">
import type { NavigationMenuItem } from '@bxshefby/b24ui-nuxt'

const items = [
  {
    label: 'Воронка продаж',
    icon: 'i-bx24-actions-connection'
  },
  {
    label: 'Аналитика продаж',
    badge: '+3'
  },
  {
    label: 'Ресурсы'
  },
  {
    label: 'Поддержка',
    icon: 'i-bx24-main-info-1',
    slot: 'support' as const
  }
] satisfies NavigationMenuItem[]
</script>

<template>
  <B24NavigationMenu :items="items" class="w-full justify-center">
    <template #support-trailing>
      <B24Badge label="44" size="sm" />
    </template>
  </B24NavigationMenu>
</template>
