<script setup lang="ts">
import { scenarios } from '../../../../staging/mock-first/scenarios'
import type { Scenario } from '../../../../staging/mock-first/scenarios'

definePageMeta({ key: route => route.path })

const route = useRoute()
const id = scenarios.find(scenario => scenario === route.params.id)
if (!id) {
  throw createError({ statusCode: 404, statusMessage: 'Template not found' })
}

const scenario: Scenario = id
const { data: catalog } = await useAsyncData('templates', () => queryCollection('templates').first())
const template = computed(() => catalog.value?.items.find(item => item.id === scenario))

const title = computed(() => [template.value?.title, template.value?.framework, 'Bitrix24 UI'].filter(Boolean).join(' · '))
const items = computed(() => catalog.value?.items ?? [])
const index = computed(() => items.value.findIndex(item => item.id === scenario))
const previous = computed(() => items.value.at(index.value - 1))
const next = computed(() => items.value[index.value + 1] ?? items.value[0])

useSeoMeta({
  title,
  description: () => template.value?.description,
  ogTitle: title,
  ogDescription: () => template.value?.description,
  ogLocale: 'ru_RU',
  ogType: 'website',
  robots: 'noindex'
})
</script>

<template>
  <B24Container class="grid gap-5 py-8">
    <div>
      <B24Button to="/templates/" label="Все шаблоны" />
    </div>
    <h1 class="text-3xl font-bold">
      {{ template?.title }} · {{ template?.framework }}
    </h1>
    <p>{{ template?.description }}</p>
    <p>Демонстрационный шаблон · B24 UI {{ template?.uiVersion }}</p>
    <img :src="`/assets/templates/business/${scenario}.webp`" :alt="template?.description" width="1000" height="625" class="w-full h-auto rounded-sm" />
    <nav aria-label="Демо и исходный код" class="flex flex-wrap gap-2">
      <B24Button v-for="link in template?.links" :key="link.to" v-bind="link" />
    </nav>
    <nav aria-label="Соседние примеры" class="flex flex-wrap gap-2">
      <B24Button v-if="previous" :to="`/templates/${previous.id}/`" :label="`← ${previous.title} · ${previous.framework}`" />
      <B24Button v-if="next" :to="`/templates/${next.id}/`" :label="`${next.title} · ${next.framework} →`" />
    </nav>
    <nav aria-label="Ресурсы BX-SHEF" class="flex flex-wrap gap-4">
      <a href="https://b24-ui.bx-shef.by/">Bitrix24 UI</a>
      <a href="https://b24-js-sdk.bx-shef.by/">JS SDK</a>
      <a href="https://b24-icons.bx-shef.by/">Icons</a>
    </nav>
  </B24Container>
</template>
