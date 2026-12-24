<script setup lang="ts">
import type { NavigationMenuItem } from '@bxshefby/b24ui-nuxt'
import { StorageSerializers, useLocalStorage } from '@vueuse/core'

// Читаем после гидратации, чтобы начальная ширина на сервере и клиенте совпадала.
const open = useLocalStorage('sidebar-resizable-open', true, { initOnMounted: true })
// Тип нельзя вывести из undefined, поэтому читаем число явно.
const width = useLocalStorage<number | undefined>('sidebar-resizable-width', undefined, { serializer: StorageSerializers.number, initOnMounted: true })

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
    <B24Sidebar
      v-model:open="open"
      v-model:width="width"
      title="Навигация"
      collapsible="icon"
      resizable
    >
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
          :aria-label="open ? 'Закрыть боковое меню' : 'Открыть боковое меню'"
          @click="open = !open"
        />
        <label class="hidden lg:flex items-center gap-2">
          Ширина меню
          <input
            type="range"
            min="12"
            max="24"
            step="0.25"
            :value="width ?? 15"
            @input="width = ($event.target as HTMLInputElement).valueAsNumber"
          >
          {{ width ?? 15 }} rem
        </label>
      </div>

      <div class="flex-1 p-4">
        <Placeholder class="size-full" />
      </div>
    </div>
  </div>
</template>
