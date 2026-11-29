<script setup lang="ts">
import type { DropdownMenuItem } from '@bxshefby/b24ui-nuxt'

const open = ref(false)

defineShortcuts({
  o: () => open.value = !open.value
})

const items: DropdownMenuItem[] = [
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
]
</script>

<template>
  <B24DropdownMenu v-model:open="open" :items="items" :b24ui="{ content: 'w-50', viewport: 'w-50' }">
    <B24Button label="Открыть" icon="i-bx24-outline-hamburger-menu" />
  </B24DropdownMenu>
</template>
