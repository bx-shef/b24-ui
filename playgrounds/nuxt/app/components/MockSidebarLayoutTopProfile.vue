<script setup lang="ts">
import { onMounted } from 'vue'
import MockSidebarLayoutMenu from './MockSidebarLayoutMenu.vue'
import { useMockMenu } from './../composables/useMockMenu'

const { dropdownMenuItems } = useMockMenu()

onMounted(() => {
  defineShortcuts(extractShortcuts(dropdownMenuItems.value))
})
</script>

<template>
  <B24Card
    variant="outline"
    :b24ui="{
      root: 'backdrop-blur-sm backdrop-brightness-90',
      body: 'flex flex-col items-start justify-between gap-[20px]'
    }"
  >
    <div class="w-full flex flex-row items-center justify-between gap-[20px]">
      <div class="flex-1 flex flex-row items-center justify-end gap-[12px]">
        <B24Avatar
          icon="i-bx24-outline-business-process-stages"
          alt="Workflows"
          size="xl"
          :b24ui="{
            root: 'bg-(--ui-color-primary-alt)',
            icon: 'size-[36px] text-(--ui-color-palette-white-base)'
          }"
        />
        <div class="flex-1">
          <ProseH1 class="text-(--b24ui-typography-label-color) leading-[29px] font-(--ui-font-weight-light)">
            Workflows
          </ProseH1>
        </div>
      </div>
      <div class="flex-1 hidden sm:flex flex-row items-center justify-end gap-[12px]">
        <B24Button size="sm" icon="i-bx24-button-camera-black" label="Chats and meetings" color="air-primary" />
        <B24Button size="sm" label="SCRUM items" color="air-selection" />
        <B24DropdownMenu
          :items="dropdownMenuItems"
          :content="{ side: 'bottom', align: 'end' }"
        >
          <B24Button size="sm" icon="i-bx24-outline-more-m" color="air-secondary-accent" />
        </B24DropdownMenu>
      </div>
    </div>
    <div>
      <MockSidebarLayoutMenu orientation="horizontal" />
    </div>
  </B24Card>
</template>
