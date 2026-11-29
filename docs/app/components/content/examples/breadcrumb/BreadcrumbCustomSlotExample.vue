<script setup lang="ts">
import type { BreadcrumbItem } from '@bxshefby/b24ui-nuxt'

const items = [
  {
    label: 'Главная',
    to: '/',
    icon: 'i-bx24-outline-home'
  },
  {
    slot: 'dropdown' as const,
    icon: 'i-bx24-outline-more-l',
    children: [
      {
        label: 'Документация',
        to: '/docs'
      },
      {
        label: 'Темы'
      },
      {
        label: 'GitHub'
      }
    ]
  },
  {
    label: 'Компоненты',
    to: '/docs/components',
    icon: 'i-bx24-outline-product'
  },
  {
    label: 'Breadcrumb',
    to: '/docs/components/breadcrumb',
    icon: 'i-bx24-outline-link'
  }
] satisfies BreadcrumbItem[]
</script>

<template>
  <B24Breadcrumb :items="items">
    <template #dropdown="{ item }">
      <B24DropdownMenu :items="item.children">
        <B24Button :icon="item.icon" color="air-tertiary-no-accent" class="p-0.5" />
      </B24DropdownMenu>
    </template>
  </B24Breadcrumb>
</template>
