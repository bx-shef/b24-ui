<script setup lang="ts">
import MockTemplate from '../../../../staging/mock-first/MockTemplate.vue'
import { scenarios } from '../../../../staging/mock-first/scenarios'
import type { Scenario } from '../../../../staging/mock-first/scenarios'

const scenario = ref<Scenario>('starter')
</script>

<template>
  <B24Container class="grid gap-4 py-8">
    <h1 class="text-3xl font-bold">
      Mock-first
    </h1>
    <B24FormField label="Сценарий">
      <select v-model="scenario" class="rounded border p-2">
        <option v-for="item in scenarios" :key="item" :value="item">
          {{ item }}
        </option>
      </select>
    </B24FormField>
    <MockTemplate :key="scenario" :scenario="scenario" />
  </B24Container>
</template>
