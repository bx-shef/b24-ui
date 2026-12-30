<script setup lang="ts">
import { joinURL } from 'ufo'
import { type ShowcaseEntry, showcaseCategories, submissionGuide } from '../../../shared/showcase'

const { baseUrl } = useRuntimeConfig().public
const showcase = useRuntimeConfig().public.showcase as ShowcaseEntry[]
const route = useRoute()
onMounted(() => {
  const current = showcase.find(item => route.hash === `#case-${item.id}`)
  if (!current) return
  const link = document.getElementById(`case-${current.id}`)
  link?.focus({ preventScroll: true })
  link?.scrollIntoView({ block: 'nearest' })
})
const title = 'Сделано на Б24 UI'
const description = 'Приложения для Битрикс24 от команды и сообщества. Посмотрите, как устроены их интерфейсы и какие компоненты пригодятся в вашем проекте.'

useSeoMeta({ title, description, ogTitle: title, ogDescription: description })
useCanonical('/raw/showcase.md')
</script>

<template>
  <main>
    <B24Container class="py-9 sm:py-14 lg:py-16 text-label">
      <div class="flex flex-wrap items-end justify-between gap-6 mb-9 sm:mb-12">
        <div class="max-w-2xl">
          <h1 class="text-[clamp(32px,5vw,64px)] leading-[1.08] font-bold tracking-tight text-balance">
            Сделано на <span class="text-[#0858a5] dark:text-[#8cc9ff]">Б24 UI</span>
          </h1>
          <p class="text-base sm:text-lg leading-relaxed mt-4 text-pretty">
            {{ description }}
          </p>
        </div>
        <div class="flex flex-wrap gap-3">
          <B24Button :to="submissionGuide" target="_blank" color="air-primary" icon="i-bx24-outline-plus-l" label="Предложить решение" />
          <B24Button to="/templates/" color="air-secondary" label="Смотреть шаблоны" />
        </div>
      </div>
      <B24PageGrid class="gap-6">
        <B24PageCard
          v-for="item in showcase"
          :id="`case-${item.id}`"
          :key="item.id"
          :to="`/showcase/${item.id}/`"
          :title="item.name"
          :as="{ title: 'h2' }"
          :description="item.summary"
          class="group wrap-anywhere overflow-hidden rounded-2xl focus-within:ring-2 focus-within:ring-blue-500"
          :b24ui="{
            container: 'p-0 sm:p-0',
            wrapper: 'items-stretch',
            header: 'mb-0',
            body: 'px-5 sm:px-6',
            title: 'text-2xl font-semibold leading-tight',
            description: 'mt-3 text-base leading-relaxed text-label',
            footer: 'px-5 pb-5 pt-6 sm:px-6'
          }"
        >
          <template #header>
            <img
              :src="joinURL(baseUrl || '/', 'assets/showcase', item.id + '.webp')"
              :alt="item.alt"
              width="1600"
              height="900"
              class="w-full aspect-video border-b border-black/10"
            >
            <div class="px-5 sm:px-6 mt-5 mb-2 text-sm font-medium text-[#0858a5] dark:text-[#8cc9ff]">
              {{ showcaseCategories[item.category] }}
            </div>
          </template>
          <template #footer>
            <div class="flex items-center justify-between gap-2 text-sm">
              <span>{{ item.author }}</span>
              <span class="text-[#0858a5] dark:text-[#8cc9ff] font-medium group-hover:underline">Подробнее →</span>
            </div>
          </template>
        </B24PageCard>
      </B24PageGrid>
    </B24Container>
  </main>
</template>

<style scoped>
/* The card link normally stretches only its child span. Give the anchor itself
   the same hit area so keyboard and fragment navigation land on the card. */
main :deep(a[id^="case-"]) {
  position: absolute;
  inset: 0;
  scroll-margin-top: 8rem;
}
</style>
