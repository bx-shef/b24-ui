<script setup lang="ts">
import type { ComparisonCopy } from './PreviewComparisonExample.vue'

const props = defineProps<{
  ready: boolean
  renovationArea: { min: number, max: number, initial: number }
  renovationPackages: readonly { id: string, name: string, rate: number, description: string }[]
  renovationPrompt: string
  renovationCopy: Record<'title' | 'lead' | 'cta' | 'packagesLegend' | 'areaLabel' | 'unit' | 'currency' | 'totalLabel' | 'totalNote' | 'emailLabel' | 'submit' | 'localNote' | 'confirmation' | 'promptName', string>
  comparisonPrompt: string
  comparisonCopy: ComparisonCopy
}>()

const copy = computed(() => props.renovationCopy)

const area = ref<number>(props.renovationArea.initial)
const packageId = ref(props.renovationPackages[0]!.id)
const selected = computed(() => props.renovationPackages.find(item => item.id === packageId.value) ?? props.renovationPackages[0]!)
const total = computed(() => selected.value.rate * area.value)
const money = new Intl.NumberFormat('ru-BY', { style: 'currency', currency: props.renovationCopy.currency, maximumFractionDigits: 0 })
const email = ref('')
const confirmation = ref('')

function submit() {
  confirmation.value = `${copy.value.confirmation} «${selected.value.name}», ${area.value} ${copy.value.unit}, ориентир ${money.format(total.value)}.`
  email.value = ''
}

watch([area, packageId], () => {
  confirmation.value = ''
})
</script>

<template>
  <section aria-labelledby="campaign-catalog" class="space-y-5">
    <h2 id="campaign-catalog" class="text-3xl font-bold text-label">
      Рекламные посадочные
    </h2>

    <div class="grid grid-cols-1 gap-5">
      <article aria-labelledby="renovation-example" class="min-w-0 overflow-hidden rounded-3xl border border-(--ui-color-divider-default) bg-elevated">
        <div data-campaign-hero class="space-y-4 px-5 py-8 sm:px-9 sm:py-11">
          <h3 id="renovation-example" class="max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">
            {{ copy.title }}
          </h3>
          <p class="max-w-lg">
            {{ copy.lead }}
          </p>
          <a href="#renovation-calculator" class="inline-flex min-h-11 items-center rounded-lg bg-white px-4 font-semibold text-[#142d2a] focus-visible:outline-2 focus-visible:outline-offset-4">
            {{ copy.cta }}
          </a>
        </div>

        <div id="renovation-calculator" class="grid scroll-mt-24 gap-6 p-5 sm:p-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.75fr)]">
          <div class="min-w-0 space-y-5">
            <fieldset :disabled="!ready" class="min-w-0 space-y-2">
              <legend class="mb-2 font-semibold text-label">
                {{ copy.packagesLegend }}
              </legend>
              <label
                v-for="item in renovationPackages"
                :key="item.id"
                class="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-(--ui-color-divider-default) p-3 has-checked:border-current"
              >
                <input v-model="packageId" type="radio" name="renovation-package" :value="item.id">
                <span class="min-w-0 grow text-label">
                  <span class="block font-semibold">{{ item.name }}</span>
                  <span class="block text-sm text-description">{{ item.description }}</span>
                </span>
                <span class="shrink-0 text-sm tabular-nums text-label">{{ item.rate }} {{ copy.currency }}/{{ copy.unit }}</span>
              </label>
            </fieldset>

            <label class="block font-semibold text-label" for="renovation-area">
              {{ copy.areaLabel }} · {{ area }} {{ copy.unit }}
            </label>
            <input
              id="renovation-area"
              v-model.number="area"
              class="h-11 w-full cursor-pointer"
              type="range"
              :min="renovationArea.min"
              :max="renovationArea.max"
              :disabled="!ready"
            >
          </div>

          <B24Card class="min-w-0">
            <p class="text-sm text-description">
              {{ copy.totalLabel }}
            </p>
            <output for="renovation-area" class="mb-2 block text-4xl font-bold tabular-nums text-label">{{ money.format(total) }}</output>
            <p class="mb-4 text-sm text-description">
              {{ area }} {{ copy.unit }} × {{ selected.rate }} {{ copy.currency }}/{{ copy.unit }}. {{ copy.totalNote }}
            </p>
            <form method="post" class="space-y-3" @submit.prevent="submit">
              <B24FormField :label="copy.emailLabel" name="renovation-email">
                <B24Input
                  v-model="email"
                  type="email"
                  autocomplete="off"
                  required
                  :disabled="!ready"
                  class="w-full"
                />
              </B24FormField>
              <B24Button
                :label="copy.submit"
                type="submit"
                color="air-primary"
                :disabled="!ready"
                class="min-h-11 whitespace-normal"
              />
              <p class="text-sm text-description">
                {{ copy.localNote }}
              </p>
              <p role="status" class="text-sm font-semibold text-label">
                {{ confirmation }}
              </p>
            </form>
          </B24Card>
        </div>

        <PreviewExamplePrompt :ready="ready" :prompt="renovationPrompt" :name="copy.promptName" />
      </article>
      <PreviewComparisonExample :ready="ready" :prompt="comparisonPrompt" :copy="comparisonCopy" />
    </div>
  </section>
</template>

<style scoped>
[data-campaign-hero] {
  color: #fff9e9;
  background-color: #142d2a;
  background-image:
    radial-gradient(ellipse at 88% 12%, #40735d, transparent 62%),
    repeating-linear-gradient(90deg, transparent 0 31px, #fff2 31px 32px),
    repeating-linear-gradient(0deg, transparent 0 31px, #fff2 31px 32px);
}
</style>
