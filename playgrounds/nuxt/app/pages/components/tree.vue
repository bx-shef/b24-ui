<script setup lang="ts">
import type { TreeItem } from '@bxshefby/b24ui-nuxt'
import theme from '#build/b24ui/tree'

const colors = Object.keys(theme.variants.color)
const sizes = Object.keys(theme.variants.size)

const attrs = reactive({
  color: [theme.defaultVariants.color],
  size: [theme.defaultVariants.size]
})

const nested = ref(true)
const virtualize = ref(false)

const items = [
  {
    label: 'app',
    defaultExpanded: true,
    slot: 'app' as const,
    children: [{
      label: 'composables',
      defaultExpanded: true,
      children: [
        { label: 'useAuth.ts', icon: 'i-bx24-file-type-txt' },
        { label: 'useUser.ts', icon: 'i-bx24-file-type-txt' }
      ]
    }, {
      label: 'components',
      children: [{
        label: 'Home',
        children: [
          { label: 'Card.vue', icon: 'i-bx24-file-type-docx' },
          { label: 'Button.vue', icon: 'i-bx24-file-type-docx' }
        ]
      }]
    }]
  },
  { label: 'app.vue', icon: 'i-bx24-file-type-docx' },
  { label: 'nuxt.config.ts', icon: 'i-bx24-file-type-pdf' }
] satisfies TreeItem[]

const itemsWithMappedId = [
  { id: 'id', title: 'hello' },
  { id: 'id2', title: 'there' },
  { id: 'id3', title: 'obiwan kenobi' }
]

const largeItems = Array(1000).fill(0).map((_, i) => ({
  label: `Item ${i + 1}`,
  icon: 'i-bx24-outline-file',
  children: [
    { label: `Child ${i + 1}-1`, icon: 'i-bx24-file-type-txt' },
    { label: `Child ${i + 1}-2`, icon: 'i-bx24-file-type-txt' }
  ]
})) satisfies TreeItem[]

const modelValue = ref<(typeof items)[number]>()
const modelValues = ref<(typeof items)>([items[items.length - 2]!])
const modelValueWithMappedId = ref<(typeof itemsWithMappedId)[number]>()
</script>

<template>
  <PlaygroundPage>
    <template #controls>
      <B24Switch v-model="nested" label="Nested" size="xs" />
      <B24Switch v-model="virtualize" label="Virtualize" size="xs" />
      <B24Select
        v-model="attrs.color"
        class="w-44"
        :items="colors"
        placeholder="Color"
        multiple
        size="xs"
      />
      <B24Select
        v-model="attrs.size"
        class="w-32"
        :items="sizes"
        placeholder="Size"
        multiple
        size="xs"
      />
    </template>

    <Matrix v-slot="props" :attrs="attrs" :b24ui="{ root: 'w-72' }">
      <B24Tree
        v-if="virtualize"
        virtualize
        :items="largeItems"
        :nested="nested"
        v-bind="props"
        class="w-full h-80"
      />

      <B24Tree
        v-else
        v-model="modelValues"
        :items="items"
        :nested="nested"
        multiple
        v-bind="props"
        class="w-full"
      />
    </Matrix>
  </PlaygroundPage>

  <!-- Typescript tests -->
  <template v-if="false">
    <B24Tree :model-value="modelValues" :items="items" multiple />
    <B24Tree :default-value="modelValues" :items="items" multiple />
    <B24Tree :items="items" multiple @update:model-value="(payload) => payload" />
    <B24Tree :model-value="modelValue" :items="items" />
    <B24Tree :default-value="modelValue" :items="items" />
    <B24Tree :items="items" @update:model-value="(payload) => payload" />

    <B24Tree v-model="modelValueWithMappedId" :items="itemsWithMappedId" :get-key="(i) => i.id" />
    <B24Tree v-model="modelValueWithMappedId" :items="itemsWithMappedId" label-key="title" />
  </template>
</template>
