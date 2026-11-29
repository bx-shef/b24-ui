<script setup lang="ts">
import type { ButtonProps } from '@bxshefby/b24ui-nuxt'
import theme from '#build/b24ui/page-hero'

const orientations = Object.keys(theme.variants.orientation)

const orientation = ref('vertical' as keyof typeof theme.variants.orientation)
const reverse = ref(false)

const links = ref<ButtonProps[]>([
  { label: 'Get started', to: 'https://bitrix24.github.io/b24ui/docs/getting-started/', color: 'air-primary' },
  { label: 'Components', to: 'https://bitrix24.github.io/b24ui/docs/components/', color: 'air-secondary-accent-2' }
])
</script>

<template>
  <PlaygroundPage>
    <template #controls>
      <B24Select v-model="orientation" :items="orientations" size="xs" />
      <B24Switch v-model="reverse" label="Reverse" size="xs" />
    </template>

    <B24PageHero
      headline="New release"
      title="Bitrix24. Your ultimate workspace."
      description="An all-in-one platform to manage your team and run your sales."
      :links="links"
      :orientation="orientation"
      :reverse="reverse"
    >
      <Placeholder v-if="orientation === 'horizontal'" class="size-full min-h-96" />
    </B24PageHero>
  </PlaygroundPage>
</template>
