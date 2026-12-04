<script setup lang="ts">
import type { DropdownMenuItem } from '@bxshefby/b24ui-nuxt'

const showBookmarks = ref(true)
const showHistory = ref(false)
const showDownloads = ref(false)

const items = computed(() => [
  {
    label: 'Интерфейс',
    icon: 'i-bx24-social-window-screen',
    type: 'label' as const
  },
  {
    label: 'Показывать закладки',
    icon: 'i-bx24-outline-bookmark-2',
    type: 'checkbox' as const,
    checked: showBookmarks.value,
    onUpdateChecked(checked: boolean) {
      showBookmarks.value = checked
    },
    onSelect(e: Event) {
      e.preventDefault()
    }
  },
  {
    label: 'Показывать историю',
    icon: 'i-bx24-main-clock-with-arrow',
    type: 'checkbox' as const,
    checked: showHistory.value,
    onUpdateChecked(checked: boolean) {
      showHistory.value = checked
    }
  },
  {
    type: 'separator' as const
  },
  {
    label: 'Показывать загрузки',
    icon: 'i-bx24-outline-cloud-download',
    type: 'checkbox' as const,
    checked: showDownloads.value,
    onUpdateChecked(checked: boolean) {
      showDownloads.value = checked
    }
  }
] satisfies DropdownMenuItem[])
</script>

<template>
  <B24DropdownMenu :items="items" :content="{ align: 'start' }" :b24ui="{ content: 'w-48', viewport: 'w-48' }">
    <B24Button label="Открыть" icon="i-bx24-outline-hamburger-menu" />
  </B24DropdownMenu>
</template>
