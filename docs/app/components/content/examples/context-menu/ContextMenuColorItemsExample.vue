<script setup lang="ts">
import type { ContextMenuItem } from '@bxshefby/b24ui-nuxt'

const items: ContextMenuItem[][] = [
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
  <B24ContextMenu :items="items">
    <div class="flex items-center justify-center rounded-md border border-dashed border-(--ui-color-design-outline-na-stroke) text-legend text-(length:--ui-font-size-sm) bg-default aspect-video w-72">
      Нажмите правой кнопкой мыши
    </div>
  </B24ContextMenu>
</template>
