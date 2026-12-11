<script setup lang="ts">
import type { NavigationMenuItem, SidebarProps } from '@bxshefby/b24ui-nuxt'

defineProps<{
  variant?: SidebarProps['variant']
  collapsible?: SidebarProps['collapsible']
  side?: SidebarProps['side']
}>()

const open = ref(true)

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
  <div
    class="flex flex-1"
    :class="[
      variant === 'inset' && 'bg-(--ui-color-g-plastic-greish-bg) dark:bg-(--ui-color-base-black-fixed)',
      side === 'right' && 'flex-row-reverse'
    ]"
  >
    <B24Sidebar
      v-model:open="open"
      :variant="variant"
      :collapsible="collapsible"
      :side="side"
      :b24ui="{
        container: 'h-full'
      }"
    >
      <template #header>
        <B24Icon v-if="open" name="i-bx24-common-b24-bitrix-24" class="w-auto h-5 " />
        <B24Icon v-else name="i-bx24-main-b-24" class="w-auto h-8 text-[#2fc6f6]" />
      </template>

      <B24NavigationMenu
        :items="items"
        orientation="vertical"
        :b24ui="{ link: 'p-1.5 overflow-hidden' }"
      />
    </B24Sidebar>

    <div class="flex-1 flex flex-col overflow-hidden lg:peer-data-[variant=floating]:my-4 peer-data-[variant=inset]:m-4 lg:peer-data-[variant=inset]:not-peer-data-[collapsible=offcanvas]:ms-0 peer-data-[variant=inset]:rounded-xl peer-data-[variant=inset]:shadow-sm peer-data-[variant=inset]:ring peer-data-[variant=inset]:ring-default bg-default">
      <div
        class="h-(--b24ui-header-height) shrink-0 flex items-center px-4"
        :class="[
          variant !== 'floating' && 'border-b border-default',
          side === 'right' && 'justify-end'
        ]"
      >
        <B24Button
          :icon="side === 'right' ? 'i-bx24-outline-open-chat' : 'i-bx24-outline-close-chat'"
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
