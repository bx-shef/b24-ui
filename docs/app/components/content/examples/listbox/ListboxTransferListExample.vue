<script setup lang="ts">
import type { ListboxItem } from '@bxshefby/b24ui-nuxt'

const items: ListboxItem[] = [
  { label: 'Франция', icon: 'i-bx24-main-location-1', value: 'FR' },
  { label: 'Германия', icon: 'i-bx24-main-location-1', value: 'DE' },
  { label: 'Италия', icon: 'i-bx24-main-location-1', value: 'IT' },
  { label: 'Испания', icon: 'i-bx24-main-location-1', value: 'ES' },
  { label: 'Нидерланды', icon: 'i-bx24-main-location-1', value: 'NL' },
  { label: 'Польша', icon: 'i-bx24-main-location-1', value: 'PL' },
  { label: 'Бельгия', icon: 'i-bx24-main-location-1', value: 'BE' },
  { label: 'Португалия', icon: 'i-bx24-main-location-1', value: 'PT' }
]

const targetItems = ref<ListboxItem[]>([])
const sourceSelection = ref<ListboxItem[]>([])
const targetSelection = ref<ListboxItem[]>([])

const sourceItems = computed(() => items.filter(item => !targetItems.value.some(t => t.value === item.value)))

function transferSelected() {
  targetItems.value = [...targetItems.value, ...sourceSelection.value]
  sourceSelection.value = []
}

function removeSelected() {
  targetItems.value = targetItems.value.filter(item => !targetSelection.value.some(t => t.value === item.value))
  targetSelection.value = []
}
</script>

<template>
  <div class="flex items-stretch gap-4 w-full">
    <div class="flex flex-col flex-1 gap-1">
      <span class="text-sm font-medium">Доступные</span>

      <B24Listbox
        v-model="sourceSelection"
        :items="sourceItems"
        multiple
        filter
        class="size-full"
      />
    </div>

    <div class="flex flex-col items-center justify-center gap-1">
      <B24Button
        icon="i-bx24-outline-chevron-right-l"
        :disabled="!sourceSelection.length"
        @click="transferSelected"
      />
      <B24Button
        icon="i-bx24-outline-chevron-left-l"
        :disabled="!targetSelection.length"
        @click="removeSelected"
      />
    </div>

    <div class="flex flex-col flex-1 gap-1">
      <span class="text-sm font-medium text-legend">Выбранные</span>

      <B24Listbox
        v-model="targetSelection"
        :items="targetItems"
        multiple
        filter
        class="size-full"
      />
    </div>
  </div>
</template>
