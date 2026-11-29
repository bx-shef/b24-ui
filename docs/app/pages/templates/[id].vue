<script setup lang="ts">
import MockTemplate from '../../../../staging/mock-first/MockTemplate.vue'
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

useSeoMeta({
  title: () => template.value ? `${template.value.title} — mock-first` : 'Mock-first',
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
    <p>Прототип на демонстрационных данных. Портал не подключён.</p>
    <MockTemplate :scenario="scenario" />
  </B24Container>
</template>
