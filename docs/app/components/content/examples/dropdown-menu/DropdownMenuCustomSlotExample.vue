<script setup lang="ts">
import type { DropdownMenuItem } from '@bxshefby/b24ui-nuxt'

const items = [
  {
    label: 'Профиль',
    icon: 'i-bx24-common-b24-user',
    slot: 'profile' as const
  }, {
    label: 'Оплата',
    icon: 'i-bx24-outline-payment'
  }, {
    label: 'Настройки',
    icon: 'i-bx24-actions-settings-3'
  }
] satisfies DropdownMenuItem[]
</script>

<template>
  <B24DropdownMenu :items="items" :b24ui="{ content: 'w-48', viewport: 'w-48' }">
    <B24Button label="Открыть" icon="i-bx24-outline-hamburger-menu" />

    <template #profile-trailing>
      <B24Icon name="i-bx24-outline-cloud-with-check" class="shrink-0 size-5 text-(--ui-color-accent-main-primary)" />
    </template>
  </B24DropdownMenu>
</template>
