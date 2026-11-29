<script setup lang="ts">
import type { TabsItem } from '@bxshefby/b24ui-nuxt'

const items: TabsItem[] = [
  {
    label: 'Аккаунт',
    icon: 'i-bx24-common-b24-user'
  },
  {
    label: 'Пароль',
    icon: 'i-bx24-main-shield-2-contour'
  }
]
</script>

<template>
  <B24Tabs :items="items" class="w-full">
    <template #content="{ item }">
      <p>This is the {{ item.label }} tab.</p>
    </template>
  </B24Tabs>
</template>
