<script setup lang="ts">
import type { TabsItem } from '@bxshefby/b24ui-nuxt'

const items: TabsItem[] = [
  {
    label: 'Главная',
    icon: 'i-bx24-main-home-page'
  },
  {
    label: 'Активность',
    icon: 'i-bx24-main-activity'
  },
  {
    label: 'Настройки',
    icon: 'i-bx24-main-settings'
  },
  {
    label: 'Профиль',
    icon: 'i-bx24-common-b24-user'
  }
]
</script>

<template>
  <B24Tabs
    :items="items"
    :content="false"
    :b24ui="{
      list: 'justify-around w-full',
      trigger: 'grow flex-col gap-1 py-1',
      label: 'text-[10px]/3'
    }"
    class="w-full"
  />
</template>
