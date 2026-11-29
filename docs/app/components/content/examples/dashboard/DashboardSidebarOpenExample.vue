<script setup lang="ts">
import type { NavigationMenuItem } from '@bxshefby/b24ui-nuxt'

const items: NavigationMenuItem[] = [
  {
    label: 'Главная',
    icon: 'i-bx24-outline-home',
    active: true
  },
  {
    label: 'Входящие',
    icon: 'i-bx24-outline-mail'
  },
  {
    label: 'Контакты',
    icon: 'i-bx24-outline-contact'
  }
]

const open = ref(true)

defineShortcuts({
  o: () => open.value = !open.value
})
</script>

<template>
  <B24DashboardSidebar
    v-model:open="open"
  >
    <template #header="{ collapsed }">
      <Logo v-if="!collapsed" class="h-5 w-auto text-label" />
      <B24Icon v-else name="i-bx24-main-b-24" class="size-10 text-[#2fc6f6] mx-auto" />
    </template>

    <B24NavigationMenu
      :items="items"
      orientation="vertical"
    />
  </B24DashboardSidebar>
</template>
