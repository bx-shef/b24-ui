<script setup lang="ts">
import type { TreeItem } from '@bxshefby/b24ui-nuxt'

const items: TreeItem[] = Array(1000).fill(0).map((_, i) => ({
  label: `Раздел ${i + 1}`,
  children: [
    { label: `Документ ${i + 1}-1`, icon: 'i-bx24-outline-file' },
    { label: `Документ ${i + 1}-2`, icon: 'i-bx24-outline-file' }
  ]
}))
</script>

<template>
  <B24Tree virtualize :items="items" class="h-80" />
</template>
