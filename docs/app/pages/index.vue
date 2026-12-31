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

const homeTitle = 'Vue-компоненты для приложений Битрикс24'

useSeoMeta({
  titleTemplate: '%s',
  title: `bx-shef UI — ${homeTitle}`,
  description: page.value.description,
  ogTitle: `Bitrix24 UI — ${homeTitle}`,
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
    <B24Container class="flex justify-center">
      <B24Button
        label="Переход с @bitrix24 на @bxshefby"
        to="/docs/getting-started/package/"
        color="air-secondary-accent-2"
        size="md"
      />
    </B24Container>
    <!-- «Для AI» — сразу после первого экрана: с главной до сценария 1–2 действия (bx-shef/b24-ui#193) -->
    <HomeAi />
    <HomeFilter />
    <HomePromoModal />
    <HomeShowcase />
    <HomeReasons :items="page.reasons" />
    <HomeTemplates />
    <HomeQuickstart :steps="page.steps" />
    <HomeCta />
  </main>
</template>
