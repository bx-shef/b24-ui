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
</script>

<template>
  <B24DashboardGroup unit="rem">
    <!-- От lg — колонка 15rem, ниже lg — шторка слева по кнопке в DashboardNavbar -->
    <B24DashboardSidebar mode="slideover" collapsible>
      <template #header>
        <Logo class="h-5 w-auto text-label" />
      </template>

      <B24NavigationMenu
        :items="items"
        orientation="vertical"
      />
    </B24DashboardSidebar>

    <B24DashboardPanel>
      <template #header>
        <!-- Кнопка шторки (toggle) встроена в DashboardNavbar: navbar нужен на каждой странице -->
        <B24DashboardNavbar title="Дашборд" />
      </template>
    </B24DashboardPanel>
  </B24DashboardGroup>
</template>
