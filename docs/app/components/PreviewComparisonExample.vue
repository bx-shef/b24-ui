<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

defineProps<{ ready: boolean, prompt: string, calculatorLink: RouteLocationRaw }>()

const split = ref(50)
const base = useRuntimeConfig().app.baseURL.replace(/\/$/, '')
const images = {
  before: `${base}/assets/templates/preview/room-before.webp`,
  after: `${base}/assets/templates/preview/room-after.webp`
}
</script>

<template>
  <article aria-labelledby="comparison-example" class="min-w-0 overflow-hidden rounded-3xl border border-(--ui-color-divider-default) bg-elevated">
    <div class="grid gap-6 p-5 sm:p-9 lg:grid-cols-[minmax(0,0.65fr)_minmax(0,1fr)] lg:items-center">
      <div class="space-y-4">
        <h3 id="comparison-example" class="text-3xl font-bold text-label sm:text-4xl">
          Комната до и после ремонта
        </h3>
        <p class="max-w-md text-description">
          Передвиньте ползунок, чтобы сравнить черновую комнату и готовый интерьер. Иллюстрации сгенерированы для этого примера.
        </p>
        <NuxtLink :to="calculatorLink" class="inline-flex min-h-11 items-center font-semibold text-label underline underline-offset-4">
          Рассчитать стоимость ремонта
        </NuxtLink>
      </div>
      <figure class="min-w-0 space-y-2">
        <div class="relative aspect-4/3 overflow-hidden rounded-xl bg-elevated">
          <img :src="images.before" alt="До ремонта: пустая комната с черновой отделкой" loading="lazy" class="absolute inset-0 size-full object-cover">
          <img
            :src="images.after"
            alt="После ремонта: готовая гостиная с диваном и деревянным полом"
            loading="lazy"
            class="absolute inset-0 size-full object-cover"
            :style="{ clipPath: `inset(0 0 0 ${split}%)` }"
          >
          <div aria-hidden="true" class="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-md" :style="{ left: `${split}%` }" />
        </div>
        <figcaption class="flex justify-between gap-3 text-sm font-semibold text-label">
          <span>До ремонта</span>
          <span>После ремонта</span>
        </figcaption>
        <input
          v-model.number="split"
          aria-label="Граница сравнения"
          :aria-valuetext="`До ремонта: ${split}%. После ремонта: ${100 - split}%.`"
          class="h-11 w-full cursor-pointer"
          type="range"
          min="0"
          max="100"
          :disabled="!ready"
        >
        <div class="flex flex-wrap gap-2">
          <B24Button label="Показать до" color="air-secondary-accent" :disabled="!ready" class="min-h-11" @click="split = 100" />
          <B24Button label="Показать после" color="air-secondary-accent" :disabled="!ready" class="min-h-11" @click="split = 0" />
        </div>
      </figure>
    </div>
    <PreviewExamplePrompt :ready="ready" :prompt="prompt" name="Промпт сравнения до и после" />
  </article>
</template>
