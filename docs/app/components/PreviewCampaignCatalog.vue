<script setup lang="ts">
import type { LandingExampleId, landingCatalog } from '../../server/data/landingCatalog'

const props = defineProps<{
  ready: boolean
  catalog: readonly Omit<(typeof landingCatalog)[number], 'keywords'>[]
  renovationArea: { min: number, max: number, initial: number }
  renovationPackages: readonly { id: string, name: string, rate: number, description: string }[]
  renovationPrompt: string
  comparisonPrompt: string
}>()

const route = useRoute()
const base = useRuntimeConfig().app.baseURL.replace(/\/$/, '')
const query = ref('')
const category = ref('')
const resultIds = ref<LandingExampleId[] | null>(null)
const source = ref<'ai' | 'keywords' | null>(null)
const error = ref('')
const pending = ref(false)
const heading = ref<HTMLHeadingElement>()
let request: AbortController | undefined

const categories = computed(() => [...new Set(props.catalog.map(item => item.category))])
const example = computed(() => props.catalog.find(item => item.id === route.query.example))
const visible = computed(() => {
  const items = resultIds.value?.flatMap(id => props.catalog.filter(item => item.id === id)) ?? props.catalog
  return items.filter(item => !category.value || item.category === category.value)
})

function exampleLink(id?: LandingExampleId) {
  return { path: route.path, query: { ...route.query, example: id } }
}

watch(example, async () => {
  await nextTick()
  heading.value?.focus()
})

function resetResults() {
  request?.abort()
  request = undefined
  pending.value = false
  resultIds.value = null
  source.value = null
  error.value = ''
}

watch(query, resetResults)
onBeforeUnmount(() => request?.abort())

async function search() {
  const text = query.value.trim()
  if (!text || pending.value) return

  resetResults()
  const current = new AbortController()
  request = current
  pending.value = true

  try {
    const result = await $fetch('/api/template-preview/search', {
      method: 'POST',
      body: { query: text },
      signal: current.signal
    })
    if (request !== current) return
    resultIds.value = result.ids
    source.value = result.source
  } catch (cause) {
    if (request !== current) return
    const status = (cause as { statusCode?: number }).statusCode
    error.value = status === 401
      ? 'Сеанс истёк. Обновите страницу и введите PIN снова.'
      : status === 429
        ? 'Слишком много запросов. Повторите поиск позже.'
        : 'Поиск не сработал. Вы можете выбрать пример из списка.'
  } finally {
    if (request === current) {
      request = undefined
      pending.value = false
    }
  }
}
</script>

<template>
  <section aria-labelledby="campaign-catalog" class="space-y-5">
    <h2 id="campaign-catalog" ref="heading" tabindex="-1" class="text-2xl font-bold text-label">
      {{ example?.title ?? 'Рекламные посадочные' }}
    </h2>

    <template v-if="example">
      <B24Button :to="exampleLink()" label="К списку примеров" color="air-secondary-accent" class="min-h-11" />
      <PreviewCalculatorExample
        v-if="example.id === 'calculator'"
        :ready="ready"
        :renovation-area="renovationArea"
        :renovation-packages="renovationPackages"
        :renovation-prompt="renovationPrompt"
      />
      <PreviewComparisonExample
        v-else
        :ready="ready"
        :prompt="comparisonPrompt"
        :calculator-link="exampleLink('calculator')"
      />
    </template>

    <template v-else>
      <form method="post" class="flex flex-col items-stretch gap-3 sm:flex-row sm:items-end" @submit.prevent="search">
        <B24FormField label="Что нужно для вашей страницы?" name="example-search" class="min-w-0 flex-1">
          <B24Input
            v-model="query"
            placeholder="Например, показать результат ремонта"
            :maxlength="240"
            :disabled="!ready"
            class="w-full"
          />
        </B24FormField>
        <B24Button
          type="submit"
          label="Подобрать примеры"
          color="air-primary"
          :loading="pending"
          :disabled="!ready || !query.trim() || pending"
          class="min-h-11 justify-center"
        />
      </form>

      <div role="group" aria-label="Фильтр по категории" class="flex flex-wrap gap-2">
        <B24Button
          v-for="item in ['', ...categories]"
          :key="item"
          :label="item || 'Все примеры'"
          :color="category === item ? 'air-primary' : 'air-secondary-accent'"
          :aria-pressed="category === item"
          class="min-h-11"
          @click="category = item"
        />
      </div>

      <div v-if="source || error || pending" class="flex flex-wrap items-center gap-3">
        <p role="status" class="text-sm text-description">
          {{ pending ? 'Подбираем примеры…' : error || (source === 'ai' ? 'Подбор ИИ' : 'Подбор по ключевым словам') }}
        </p>
        <B24Button
          v-if="!pending"
          label="Сбросить поиск"
          color="air-secondary-accent"
          class="min-h-11"
          @click="query = ''; resetResults()"
        />
      </div>

      <p v-if="visible.length === 0" role="status" class="text-description">
        Подходящих примеров нет. Измените запрос или фильтр.
      </p>
      <div class="grid gap-5 sm:grid-cols-2">
        <B24Card v-for="item in visible" :key="item.id" class="min-w-0">
          <article class="flex h-full flex-col gap-4">
            <img :src="base + item.image" :alt="item.imageAlt" class="aspect-[3/2] w-full rounded-xl object-cover">
            <div class="space-y-2">
              <B24Badge :label="item.category" color="air-secondary" />
              <h3 class="text-xl font-bold text-label">
                {{ item.title }}
              </h3>
              <p class="text-description">
                {{ item.description }}
              </p>
            </div>
            <dl class="grow space-y-2 text-sm">
              <div><dt class="font-semibold text-label">Польза</dt><dd class="text-description">{{ item.benefit }}</dd></div>
              <div><dt class="font-semibold text-label">Где применить</dt><dd class="text-description">{{ item.placement }}</dd></div>
            </dl>
            <B24Button :to="exampleLink(item.id)" :label="`Открыть: ${item.title}`" color="air-primary" class="min-h-11 self-start whitespace-normal" />
          </article>
        </B24Card>
      </div>
    </template>
  </section>
</template>
