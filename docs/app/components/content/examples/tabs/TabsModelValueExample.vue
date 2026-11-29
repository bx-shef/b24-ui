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

const active = ref('0')

// Примечание: только для демонстрации, в реальном проекте так делать не стоит.
onMounted(() => {
  setInterval(() => {
    active.value = String((Number(active.value) + 1) % items.length)
  }, 2000)
})
</script>

<template>
  <B24Tabs v-model="active" :content="false" :items="items" class="w-full" />
</template>
