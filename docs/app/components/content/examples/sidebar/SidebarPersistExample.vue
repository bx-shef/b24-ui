<script setup lang="ts">
import type { NavigationMenuItem } from '@bxshefby/b24ui-nuxt'
import { useLocalStorage } from '@vueuse/core'

const open = useLocalStorage('sidebar-open', true)

defineShortcuts({
  o: () => open.value = !open.value
})

const items: NavigationMenuItem[] = [
  {
    label: 'Главная',
    icon: 'i-bx24-outline-home',
    active: true
  },
  {
    label: 'Входящие',
    icon: 'i-bx24-outline-mail',
    badge: '4'
  },
  {
    label: 'Контакты',
    icon: 'i-bx24-outline-contact'
  }
]
</script>

<template>
  <div class="flex flex-1">
    <B24Sidebar v-model:open="open" title="Навигация" collapsible="icon">
      <B24NavigationMenu
        :items="items"
        orientation="vertical"
        :b24ui="{ link: 'p-1.5 overflow-hidden' }"
      />
    </B24Sidebar>

    <div class="flex-1 flex flex-col">
      <div class="h-(--b24ui-header-height) shrink-0 flex items-center px-4 border-b border-default">
        <B24Button
          icon="i-bx24-outline-open-chat"
          color="air-tertiary"
          aria-label="Переключить боковое меню"
          @click="open = !open"
        />
      </div>

      <div class="flex-1 p-4">
        <Placeholder class="size-full" />
      </div>
    </div>
  </div>
</template>
