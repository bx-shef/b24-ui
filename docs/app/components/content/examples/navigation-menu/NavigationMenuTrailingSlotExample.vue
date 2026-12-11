<script setup lang="ts">
import type { NavigationMenuItem, DropdownMenuItem } from '@bxshefby/b24ui-nuxt'

const items: NavigationMenuItem[][] = [
  [
    {
      label: 'Личное',
      type: 'label',
      slot: 'personal-label' as const
    },
    {
      label: 'Дизайн-система',
      as: 'div',
      icon: 'i-bx24-outline-folder',
      active: true
    },
    {
      label: 'Путешествия',
      as: 'div',
      icon: 'i-bx24-outline-folder'
    }
  ],
  [
    {
      label: 'Команды',
      type: 'label',
      slot: 'teams-label' as const
    },
    {
      label: 'Разработка',
      as: 'div',
      icon: 'i-bx24-outline-folder'
    },
    {
      label: 'Маркетинг',
      as: 'div',
      icon: 'i-bx24-outline-folder'
    }
  ]
]

const dropdownItems: DropdownMenuItem[][] = [
  [
    { label: 'Просмотреть проект', icon: 'i-bx24-crm-book-open' },
    { label: 'Поделиться проектом', icon: 'i-bx24-main-share-1' }
  ],
  [
    { label: 'Удалить проект', icon: 'i-bx24-outline-trashcan', color: 'air-primary-alert' }
  ]
]
</script>

<template>
  <B24NavigationMenu
    orientation="vertical"
    :items="items"
    :b24ui="{ label: 'flex items-center justify-between gap-1.5 ' }"
    class="w-48"
  >
    <template #personal-label-trailing>
      <B24Button aria-label="Добавить личный проект" icon="i-bx24-outline-plus-l" color="air-tertiary" size="xs" />
    </template>

    <template #teams-label-trailing>
      <B24Button aria-label="Добавить команду" icon="i-bx24-outline-plus-l" color="air-tertiary" size="xs" />
    </template>

    <template #item-trailing="{ item }">
      <div class="flex -me-1.5 -my-0.5 translate-x-full rtl:-translate-x-full group-hover:translate-x-0 focus-within:translate-x-0 has-data-[state=open]:translate-x-0 transition-transform">
        <B24DropdownMenu
          :items="dropdownItems"
          :content="{ align: 'start' }"
          :modal="false"
          size="xs"
        >
          <B24Button
            :aria-label="`Действия: ${item.label}`"
            icon="i-bx24-outline-more-m"
            color="air-tertiary"
            size="xs"
            class="text-description hover:text-label hover:bg-(--ui-color-accent-soft-element-blue)/40 data-[state=open]:bg-(--ui-color-accent-soft-element-blue)/30 me-1.5"
          />
        </B24DropdownMenu>
      </div>
    </template>
  </B24NavigationMenu>
</template>
