<script setup lang="ts">
import type { ProgressGroupItem } from '@bxshefby/b24ui-nuxt'

const max = 128

const items: ProgressGroupItem[] = [
  { label: 'Системная', value: 24, color: 'air-secondary', icon: 'i-bx24-main-settings' },
  { label: 'Приложения', value: 8, color: 'air-primary-alert', icon: 'i-bx24-outline-apps' },
  { label: 'Документы', value: 12, color: 'air-primary-warning', icon: 'i-bx24-main-file' },
  { label: 'Мультимедиа', value: 42, color: 'air-primary-success', icon: 'i-bx24-main-play-circle' }
]

const used = items.reduce((total, item) => total + (item.value ?? 0), 0)
</script>

<template>
  <B24ProgressGroup :items="items" :max="max" status class="w-96" :b24ui="{ status: 'w-full justify-between' }">
    <template #status>
      <p>{{ used }}GB used</p>
      <p class="text-description">
        {{ max - used }}GB remaining
      </p>
    </template>
  </B24ProgressGroup>
</template>
