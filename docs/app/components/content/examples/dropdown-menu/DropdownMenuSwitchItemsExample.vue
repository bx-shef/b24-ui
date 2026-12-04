<script setup lang="ts">
import type { DropdownMenuItem } from '@bxshefby/b24ui-nuxt'

const showBookmarks = ref(true)
const showHistory = ref(false)
const showDownloads = ref(false)

const items = computed(() => [
  {
    label: 'Показывать закладки',
    icon: 'i-bx24-outline-bookmark-2',
    slot: 'switch' as const,
    checked: showBookmarks.value,
    onSelect(e: Event) {
      e.preventDefault()
      showBookmarks.value = !showBookmarks.value
    }
  },
  {
    label: 'Показывать историю',
    icon: 'i-bx24-main-clock-with-arrow',
    slot: 'switch' as const,
    checked: showHistory.value,
    onSelect(e: Event) {
      e.preventDefault()
      showHistory.value = !showHistory.value
    }
  },
  {
    label: 'Показывать загрузки',
    icon: 'i-bx24-outline-cloud-download',
    slot: 'switch' as const,
    checked: showDownloads.value,
    onSelect(e: Event) {
      e.preventDefault()
      showDownloads.value = !showDownloads.value
    }
  }
] satisfies DropdownMenuItem[])
</script>

<template>
  <B24DropdownMenu :items="items" :content="{ align: 'start' }" :b24ui="{ content: 'w-48', viewport: 'w-48' }">
    <B24Button label="Открыть" icon="i-bx24-outline-hamburger-menu" />

    <template #switch-trailing="{ item }">
      <B24Switch :model-value="item.checked" tabindex="-1" />
    </template>
  </B24DropdownMenu>
</template>
