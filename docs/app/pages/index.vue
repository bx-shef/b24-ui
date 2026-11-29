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

// Заголовок главной — само название, без «- Bitrix24 UI» (иначе «Bitrix24 UI - Bitrix24 UI»).
const homeTitle = 'Bitrix24 UI — Vue-компоненты для приложений Битрикс24'

useSeoMeta({
  titleTemplate: '%s',
  title: homeTitle,
  description: page.value.description,
  ogTitle: homeTitle,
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
