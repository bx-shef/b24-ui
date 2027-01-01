<script setup lang="ts">
const { inset = true } = defineProps<{ inset?: boolean }>()

const snapPoints = [0.35, 0.6, 1]
const snapPoint = ref<number | string | null>(0.35)
const places = [
  { name: 'Кофейня на углу', distance: '120 м' },
  { name: 'Городской парк', distance: '350 м' },
  { name: 'Библиотека', distance: '400 м' },
  { name: 'Рынок', distance: '550 м' },
  { name: 'Спортивный центр', distance: '700 м' },
  { name: 'Музей современного искусства', distance: '1,1 км' },
  { name: 'Кинотеатр', distance: '1,6 км' },
  { name: 'Вокзал', distance: '2 км' }
]
</script>

<template>
  <B24Drawer
    v-model:snap-point="snapPoint"
    :snap-points="snapPoints"
    :inset="inset"
    title="Места поблизости"
    description="Перетащите шторку или выберите высоту кнопкой."
    :b24ui="{ container: 'max-w-xl mx-auto' }"
    close
    handle
  >
    <B24Button label="Показать места" color="air-primary" />

    <template #actions>
      <B24Button
        color="air-secondary-no-accent"
        :label="snapPoint === 1 ? 'Свернуть' : 'Развернуть'"
        @click="snapPoint = snapPoint === 1 ? 0.35 : 1"
      />
    </template>

    <template #body>
      <ul class="divide-y divide-default">
        <li v-for="place in places" :key="place.name" class="flex items-center justify-between gap-3 py-3">
          <span class="font-medium text-label">{{ place.name }}</span>
          <span class="shrink-0 text-description">{{ place.distance }}</span>
        </li>
      </ul>
    </template>
  </B24Drawer>
</template>
