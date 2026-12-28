<script setup lang="ts">
import { joinURL } from 'ufo'
import { type ShowcaseEntry, showcaseCategories } from '../../../shared/showcase'

definePageMeta({ key: route => route.path })

const { baseUrl, canonicalUrl } = useRuntimeConfig().public
const showcase = useRuntimeConfig().public.showcase as ShowcaseEntry[]
const route = useRoute()
const item = showcase.find(entry => entry.id === route.params.id)
if (!item) {
  throw createError({ statusCode: 404, statusMessage: 'Not Found', fatal: true })
}

const heading = useTemplateRef('heading')
onMounted(() => heading.value?.focus({ preventScroll: true }))
const cover = joinURL(baseUrl || '/', 'assets/showcase', item.id + '.webp')
useSeoMeta({
  title: item.name,
  description: item.summary,
  ogTitle: item.name,
  ogDescription: item.summary,
  ogImage: joinURL(canonicalUrl, cover),
  ogImageAlt: item.alt
})
useCanonical(`/raw/showcase/${item.id}.md`)
</script>

<template>
  <main>
    <B24Container class="py-7 sm:py-12 text-label">
      <NuxtLink :to="`/showcase/#case-${item.id}`" class="inline-flex items-center min-h-11 text-[#0858a5] dark:text-[#8cc9ff] hover:underline">
        ← Все решения
      </NuxtLink>
      <div class="mt-5 grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
        <div class="min-w-0 wrap-anywhere">
          <p class="text-sm font-medium">
            {{ showcaseCategories[item.category] }} · {{ item.author }}
          </p>
          <h1 ref="heading" tabindex="-1" class="outline-none text-4xl sm:text-5xl font-bold leading-tight mt-3 text-balance">
            {{ item.name }}
          </h1>
          <p class="mt-4 text-lg leading-relaxed">
            {{ item.summary }}
          </p>
          <div class="mt-6 flex flex-wrap gap-3">
            <B24Button :to="item.url" target="_blank" color="air-primary" label="Открыть проект" />
            <B24Button
              v-if="item.repository"
              :to="item.repository"
              target="_blank"
              color="air-secondary"
              icon="i-bx24-outline-link"
              :label="`Код · ${item.repositoryHost}`"
            />
          </div>
          <p class="mt-2 text-sm">
            {{ item.host }}
          </p>
        </div>
        <img :src="cover" :alt="item.alt" width="1600" height="900" class="w-full rounded-2xl border border-black/10 shadow-sm">
      </div>
      <section class="max-w-3xl mt-10 sm:mt-14">
        <h2 class="text-2xl font-semibold">
          Как устроен интерфейс
        </h2>
        <p class="mt-3 text-base leading-relaxed">
          {{ item.usage }}
        </p>
        <div class="flex flex-wrap gap-3 mt-5">
          <B24Button
            v-for="component in item.components"
            :key="component.slug"
            :to="`/docs/components/${component.slug}/`"
            :label="component.name"
            color="air-secondary"
          />
        </div>
        <p class="mt-5 text-sm">
          {{ item.package }} · {{ item.version }}
        </p>
      </section>
    </B24Container>
  </main>
</template>
