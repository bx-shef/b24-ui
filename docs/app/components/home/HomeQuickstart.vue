<script setup lang="ts">
type StepCode = { code: string, filename: string, lang: string, note?: string }
type Step = { title: string, nuxt: StepCode, vue: StepCode }

defineProps<{ steps: Step[] }>()

const { framework, setFramework } = useFrameworks()
// Начальное значение — 'nuxt' (как у разметки сервера), cookie применяется после монтирования
const tab = ref('nuxt')
onMounted(() => {
  tab.value = framework.value
})
watch(framework, (value) => {
  tab.value = value
})
function onTab(value: string | number) {
  tab.value = String(value)
  setFramework(String(value) as 'nuxt' | 'vue', 'quickstart')
}
const tabs = [{ label: 'Nuxt', value: 'nuxt' }, { label: 'Vue', value: 'vue' }]

function fence(step: StepCode) {
  return `\`\`\`${step.lang} [${step.filename}]\n${step.code.trimEnd()}\n\`\`\``
}
</script>

<template>
  <B24Container class="px-[22px] lg:px-8 py-8 sm:py-12">
    <div class="mb-6 sm:mb-8 sm:text-center">
      <h2 class="mb-2 text-3xl sm:text-4xl font-bold text-label">
        Быстрый старт
      </h2>
      <p class="mb-4 text-description text-(length:--ui-font-size-lg)">
        Три шага до первой кнопки.
      </p>
      <div class="flex sm:justify-center">
        <B24Tabs
          :model-value="tab"
          :items="tabs"
          :content="false"
          size="md"
          class="w-48"
          @update:model-value="onTab"
        />
      </div>
    </div>

    <ol class="mx-auto max-w-3xl list-none p-0 m-0 flex flex-col gap-6">
      <li v-for="(step, index) in steps" :key="step.title" class="flex gap-4">
        <span class="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-(--tai-accent) text-sm font-bold text-white" aria-hidden="true">
          {{ index + 1 }}
        </span>
        <div class="min-w-0 flex-1">
          <h3 class="mb-2 text-xl font-semibold text-label">
            {{ step.title }}
          </h3>
          <template v-for="fw in ['nuxt', 'vue'] as const" :key="fw">
            <div :class="`${fw}-only`">
              <MDC :value="fence(step[fw])" :cache-key="`home-step-${index}-${fw}`" class="*:first:mt-0 *:last:mb-0" />
              <p v-if="step[fw].note" class="mb-0 mt-2 text-sm text-description">
                {{ step[fw].note }}
              </p>
            </div>
          </template>
        </div>
      </li>
    </ol>

    <div class="mt-8 flex flex-wrap justify-center gap-3">
      <B24Button label="Установка для Nuxt" to="/docs/getting-started/installation/nuxt/" class="nuxt-only" color="air-secondary-accent-2" />
      <B24Button label="Установка для Vue" to="/docs/getting-started/installation/vue/" class="vue-only" color="air-secondary-accent-2" />
    </div>
  </B24Container>
</template>
