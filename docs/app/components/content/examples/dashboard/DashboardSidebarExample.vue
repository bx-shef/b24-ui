<script setup lang="ts">
import type { NavigationMenuItem } from '@bxshefby/b24ui-nuxt'

const items: NavigationMenuItem[][] = [
  [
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
    },
    {
      label: 'Настройки',
      icon: 'i-bx24-outline-settings',
      defaultOpen: true,
      children: [
        {
          label: 'Общие'
        },
        {
          label: 'Участники'
        },
        {
          label: 'Уведомления'
        }
      ]
    }
  ],
  [
    {
      label: 'Обратная связь',
      icon: 'i-bx24-outline-feedback',
      to: 'https://github.com/bx-shef/b24-ui/issues',
      target: '_blank'
    },
    {
      label: 'Помощь и поддержка',
      icon: 'i-bx24-outline-info-circle',
      to: 'https://github.com/bx-shef/b24-ui',
      target: '_blank'
    }
  ]
]
</script>

<template>
  <B24DashboardSidebar
    collapsible
    resizable
    class="border-e-1"
  >
    <template #header="{ collapsed }">
      <Logo v-if="!collapsed" class="h-5 w-auto shrink-0 text-label" />
      <B24Icon v-else name="i-bx24-main-b-24" class="size-10 text-[#2fc6f6] mx-auto" />
    </template>

    <template #default="{ collapsed }">
      <B24DashboardSearchButton :collapsed="collapsed" />

      <B24NavigationMenu
        :collapsed="collapsed"
        :items="items[0]"
        orientation="vertical"
      />

      <B24NavigationMenu
        :collapsed="collapsed"
        :items="items[1]"
        orientation="vertical"
        class="mt-auto"
      />
    </template>

    <template #footer="{ collapsed }">
      <B24Button
        :avatar="{
          src: 'https://github.com/bitrix24.png',
          loading: 'lazy' as const
        }"
        :label="collapsed ? undefined : 'Bitrix24'"
        class="w-full"
        :block="collapsed"
      />
    </template>
  </B24DashboardSidebar>
</template>
