<script setup lang="ts">
import { sections } from '../utils/sections'
import { guides, stories } from '../utils/field-guides'

const route = useRoute()
const entry = computed(() => {
  const section = String(route.params.section)
  if (!Object.hasOwn(sections, section))
    throw createError({ statusCode: 404, statusMessage: 'Section not found' })
  return sections[section as keyof typeof sections]
})
useSeoMeta({
  ogImageAlt: () => entry.value.title,
  title: () => entry.value.title + ' · Маршрут',
  ogTitle: () => entry.value.title + ' · Маршрут',
  description: () => entry.value.items[0]?.description,
  ogDescription: () => entry.value.items[0]?.description
})
</script>

<template>
  <B24Container class="py-8">
    <B24PageHeader :title="entry.title" :description="entry.items[0]?.description" />
    <B24PageBody>
      <B24Timeline v-if="route.params.section === 'changelog'" :items="entry.items" />
      <B24PageGrid v-else-if="route.params.section === 'docs'">
        <B24PageCard
          v-for="guide in guides"
          :key="guide.slug"
          :title="guide.title"
          :description="guide.description"
          :to="'/docs/' + guide.slug"
        />
      </B24PageGrid>
      <B24PageGrid v-else>
        <B24PageCard
          v-for="story in stories"
          :key="story.slug"
          :title="story.title"
          :description="story.description"
          :to="'/blog/' + story.slug"
          ><template #footer
            ><time :datetime="story.date">{{ story.date }}</time></template
          ></B24PageCard
        >
      </B24PageGrid>
    </B24PageBody>
  </B24Container>
</template>
