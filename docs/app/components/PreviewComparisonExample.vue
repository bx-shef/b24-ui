<script setup lang="ts">
export interface ComparisonSide { label: string, show: string, alt: string, src: string }
export interface ComparisonCopy { title: string, description: string, cta: string, before: ComparisonSide, after: ComparisonSide, promptName: string }

const props = defineProps<{ ready: boolean, prompt: string, copy: ComparisonCopy }>()

const split = ref(50)
const base = useRuntimeConfig().app.baseURL.replace(/\/$/, '')
const images = computed(() => ({
  before: base + props.copy.before.src,
  after: base + props.copy.after.src
}))
</script>

<template>
  <article aria-labelledby="comparison-example" class="min-w-0 overflow-hidden rounded-3xl border border-(--ui-color-divider-default) bg-elevated">
    <div class="grid gap-6 p-5 sm:p-9 lg:grid-cols-[minmax(0,0.65fr)_minmax(0,1fr)] lg:items-center">
      <div class="space-y-4">
        <h3 id="comparison-example" class="text-3xl font-bold text-label sm:text-4xl">
          {{ copy.title }}
        </h3>
        <p class="max-w-md text-description">
          {{ copy.description }}
        </p>
        <NuxtLink to="#renovation-calculator" class="inline-flex min-h-11 items-center font-semibold text-label underline underline-offset-4">
          {{ copy.cta }}
        </NuxtLink>
      </div>
      <figure class="min-w-0 space-y-2">
        <div class="relative aspect-4/3 overflow-hidden rounded-xl bg-elevated">
          <img :src="images.before" :alt="copy.before.alt" loading="lazy" class="absolute inset-0 size-full object-cover">
          <img
            :src="images.after"
            :alt="copy.after.alt"
            loading="lazy"
            class="absolute inset-0 size-full object-cover"
            :style="{ clipPath: `inset(0 0 0 ${split}%)` }"
          >
          <div aria-hidden="true" class="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-md" :style="{ left: `${split}%` }" />
        </div>
        <figcaption class="flex justify-between gap-3 text-sm font-semibold text-label">
          <span>{{ copy.before.label }}</span>
          <span>{{ copy.after.label }}</span>
        </figcaption>
        <input
          v-model.number="split"
          aria-label="Граница сравнения"
          :aria-valuetext="`${copy.before.label}: ${split}%. ${copy.after.label}: ${100 - split}%.`"
          class="h-11 w-full cursor-pointer"
          type="range"
          min="0"
          max="100"
          :disabled="!ready"
        >
        <div class="flex flex-wrap gap-2">
          <B24Button :label="copy.before.show" color="air-secondary-accent" :disabled="!ready" class="min-h-11" @click="split = 100" />
          <B24Button :label="copy.after.show" color="air-secondary-accent" :disabled="!ready" class="min-h-11" @click="split = 0" />
        </div>
      </figure>
    </div>
    <PreviewExamplePrompt :ready="ready" :prompt="prompt" :name="copy.promptName" />
  </article>
</template>
