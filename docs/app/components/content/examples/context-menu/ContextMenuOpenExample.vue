<script setup lang="ts">
import type { ContextMenuItem } from '@bxshefby/b24ui-nuxt'

const open = ref(false)

defineShortcuts({
  o: () => open.value = !open.value
})

const items: ContextMenuItem[] = [
  {
    label: 'Профиль',
    icon: 'i-bx24-common-b24-user'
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
  <B24ContextMenu v-model:open="open" :items="items" :b24ui="{ content: 'w-50' }">
    <div class="flex items-center justify-center rounded-md border border-dashed border-(--ui-color-design-outline-na-stroke) text-legend text-(length:--ui-font-size-sm) bg-default aspect-video w-72">
      Нажмите правой кнопкой мыши
    </div>
  </B24ContextMenu>
</template>
