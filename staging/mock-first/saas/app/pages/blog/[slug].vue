<script setup lang="ts">
import { stories } from '../../utils/field-guides'
const route = useRoute()
const entry = computed(() => {
  const item = stories.find((row) => row.slug === route.params.slug)
  if (!item) throw createError({ statusCode: 404, statusMessage: 'Article not found' })
  return item
})
useHead(() => ({
  script: [
    {
      type: 'application/ld+json',
      textContent: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: entry.value.title,
        description: entry.value.description,
        inLanguage: 'ru',
        url: 'https://saas.templates.bx-shef.by' + route.path
      })
    }
  ]
}))
useSeoMeta({
  ogImageAlt: () => entry.value.title,
  ogType: 'article',
  title: () => entry.value.title + ' · Маршрут',
  ogTitle: () => entry.value.title,
  description: () => entry.value.description,
  ogDescription: () => entry.value.description
})
</script>
<template>
  <B24Container class="py-8">
    <B24Page>
      <div class="max-w-3xl mx-auto">
        <B24PageHeader :title="entry.title" :description="entry.description" /><B24PageBody
          as="article"
          class="grid gap-6"
        >
          <p>
            {{ entry.author }} · <time :datetime="entry.date">{{ entry.date }}</time>
          </p>
          <p v-for="paragraph in entry.paragraphs" :key="paragraph">{{ paragraph }}</p>
          <B24Button
            class="justify-self-start"
            label="Открыть регламент"
            :to="'/docs/' + entry.guide"
            color="air-primary"
          />
          <B24Link to="/blog">Все статьи</B24Link></B24PageBody
        >
      </div>
    </B24Page>
  </B24Container>
</template>
