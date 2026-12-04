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

const collapsed = ref(false)
</script>

<template>
  <B24DashboardGroup unit="px" :persistent="false">
    <B24DashboardSidebar
      v-model:collapsed="collapsed"
      collapsible
      :default-size="260"
      :collapsed-size="64"
      class="border-e-1"
    >
      <template #header>
        <Logo v-if="!collapsed" class="h-5 w-auto text-label" />
        <B24DashboardSidebarCollapse :class="collapsed ? 'mx-auto' : 'ms-auto'" />
      </template>

      <B24NavigationMenu
        :collapsed="collapsed"
        :items="items"
        orientation="vertical"
      />
    </B24DashboardSidebar>

    <B24DashboardPanel>
      <template #header>
        <B24DashboardNavbar title="Дашборд" />
      </template>
    </B24DashboardPanel>
  </B24DashboardGroup>
</template>
