<script setup lang="ts">
import type { NavigationMenuItem } from '@bxshefby/b24ui-nuxt'

const open = ref(false)
const peek = ref(false)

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
    <B24Button
      icon="i-bx24-outline-open-chat"
      color="air-tertiary"
      :aria-expanded="open"
      :aria-label="open ? 'Закрыть боковое меню' : 'Открыть боковое меню'"
      class="fixed top-4 start-4 z-40"
      @click="open = !open"
      @pointerenter="peek = true"
      @pointerleave="peek = false"
    />

    <B24Sidebar
      v-model:open="open"
      v-model:peek="peek"
      title="Навигация"
      collapsible="offcanvas"
      resizable
      :b24ui="{
        container: 'h-full',
        header: 'lg:ps-14'
      }"
    >
      <B24NavigationMenu
        :items="items"
        orientation="vertical"
        :b24ui="{ link: 'p-1.5 overflow-hidden' }"
      />
    </B24Sidebar>

    <div class="flex-1 flex flex-col">
      <div class="h-(--b24ui-header-height) shrink-0 border-b border-default" />

      <div class="flex-1 p-4">
        <Placeholder class="size-full" />
      </div>
    </div>
  </div>
</template>
