<script setup lang="ts">
import { renovationArea, renovationPackages, renovationPrompt } from '#shared/landingCampaignExample'

defineProps<{ ready: boolean }>()

const area = ref<number>(renovationArea.initial)
const packageId = ref<(typeof renovationPackages)[number]['id']>('refresh')
const selected = computed(() => renovationPackages.find(item => item.id === packageId.value) ?? renovationPackages[0])
const total = computed(() => selected.value.rate * area.value)
const money = new Intl.NumberFormat('ru-BY', { style: 'currency', currency: 'BYN', maximumFractionDigits: 0 })
const email = ref('')
const confirmation = ref('')
const copyStatus = ref('')
const promptText = ref<HTMLTextAreaElement>()
const promptDetails = ref<HTMLDetailsElement>()

function submit() {
  confirmation.value = `Тестовая заявка принята. «${selected.value.name}», ${area.value} м², ориентир ${money.format(total.value)}.`
  email.value = ''
}

watch([area, packageId], () => {
  confirmation.value = ''
})

async function copy() {
  try {
    await navigator.clipboard.writeText(renovationPrompt)
    copyStatus.value = 'Промпт примера скопирован.'
  } catch {
    if (promptDetails.value) promptDetails.value.open = true
    promptText.value?.focus()
    promptText.value?.select()
    copyStatus.value = 'Текст выделен. Скопируйте его вручную.'
  }
}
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
            Ремонт с понятной сметой
          </h3>
          <p class="max-w-lg">
            Сравните два пакета для комнаты и узнайте ориентировочную стоимость до заявки.
          </p>
          <a href="#renovation-calculator" class="inline-flex min-h-11 items-center rounded-lg bg-white px-4 font-semibold text-[#142d2a] focus-visible:outline-2 focus-visible:outline-offset-4">
            Рассчитать стоимость
          </a>
        </div>

        <div id="renovation-calculator" class="grid scroll-mt-24 gap-6 p-5 sm:p-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.75fr)]">
          <div class="min-w-0 space-y-5">
            <fieldset :disabled="!ready" class="min-w-0 space-y-2">
              <legend class="mb-2 font-semibold text-label">
                Пакет работ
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
                <span class="shrink-0 text-sm tabular-nums text-label">{{ item.rate }} BYN/м²</span>
              </label>
            </fieldset>

            <label class="block font-semibold text-label" for="renovation-area">
              Площадь комнаты · {{ area }} м²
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
              Ориентир за работы
            </p>
            <output for="renovation-area" class="mb-2 block text-4xl font-bold tabular-nums text-label">{{ money.format(total) }}</output>
            <p class="mb-4 text-sm text-description">
              {{ area }} м² × {{ selected.rate }} BYN/м². Материалы не включены.
            </p>
            <form method="post" class="space-y-3" @submit.prevent="submit">
              <B24FormField label="Тестовый email" name="renovation-email">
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
                label="Отправить тестовую заявку"
                type="submit"
                color="air-primary"
                :disabled="!ready"
                class="min-h-11 whitespace-normal"
              />
              <p class="text-sm text-description">
                Демо-заявка остаётся в браузере.
              </p>
              <p role="status" class="text-sm font-semibold text-label">
                {{ confirmation }}
              </p>
            </form>
          </B24Card>
        </div>

        <div class="space-y-3 border-t border-(--ui-color-divider-default) p-5 sm:px-9">
          <div class="flex flex-wrap items-center gap-3">
            <B24Button
              label="Скопировать промпт примера"
              color="air-primary"
              :disabled="!ready"
              class="min-h-11 whitespace-normal"
              @click="copy"
            />
            <span role="status" class="text-sm text-description">{{ copyStatus }}</span>
          </div>
          <details ref="promptDetails">
            <summary class="min-h-11 cursor-pointer py-2 text-label">
              Промпт для шаблона Landing
            </summary>
            <textarea
              ref="promptText"
              aria-label="Промпт рекламной посадочной"
              readonly
              :value="renovationPrompt"
              rows="8"
              class="mt-2 w-full rounded-xl border border-(--ui-color-divider-default) bg-elevated p-3 text-sm text-label"
            />
          </details>
        </div>
      </article>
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
