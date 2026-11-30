<script setup lang="ts">
import { sections } from '../utils/sections'

const route = useRoute()
const entry = computed(() => {
  const section = String(route.params.section)
  if (!Object.hasOwn(sections, section))
    throw createError({ statusCode: 404, statusMessage: 'Section not found' })
  return sections[section as keyof typeof sections]
})
useSeoMeta({
  title: () => entry.value.title + ' · Маршрут',
  ogTitle: () => entry.value.title + ' · Маршрут',
  description: () => entry.value.items[0]?.description,
  ogDescription: () => entry.value.items[0]?.description
})
</script>

<template>
  <B24Container class="grid gap-4 py-8 text-(--ui-color-base-0)">
    <h1 class="text-3xl font-bold">
      {{ entry.title }}
    </h1>
    <B24Timeline v-if="route.params.section === 'changelog'" :items="entry.items" />
    <B24PageGrid v-else>
      <B24PageCard v-for="item in entry.items" :key="item.title" v-bind="item" />
    </B24PageGrid>
  </B24Container>
</template>
