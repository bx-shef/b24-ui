<script setup lang="ts">
const { data: page } = await useAsyncData('index', () => queryCollection('index').first())
if (!page.value) {
  throw createError({ status: 404, statusText: 'Страница не найдена', fatal: true })
}

const config = useRuntimeConfig()

if (import.meta.server) {
  prerenderRoutes([`${config.public.baseUrl}/raw/index.md`])

  useSchemaOrg([
    defineSoftwareApp({
      name: 'Bitrix24 UI',
      operatingSystem: 'Web',
      applicationCategory: 'DeveloperApplication',
      offers: { price: 0, priceCurrency: 'USD' }
    })
  ])
}

useCanonical(`/raw/index.md`)

useSeoMeta({
  titleTemplate: '%s - Bitrix24 UI',
  title: page.value.title,
  description: page.value.description,
  ogTitle: `${page.value.title} - Bitrix24 UI`,
  ogDescription: page.value.description
})
</script>

<template>
  <main v-if="page">
    <HomeHero
      :title="page.hero.title"
      :description="page.hero.description"
      :command="page.hero.command"
      :links="page.hero.links"
    />
    <HomeShowcase />
    <HomeReasons :items="page.reasons" />
    <HomeTemplates />
    <HomeAi />
    <HomeQuickstart :steps="page.steps" />
    <HomeCta />
  </main>
</template>
