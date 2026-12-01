<script setup lang="ts">
import theme from '#build/b24ui/blog-post'

const variants = Object.keys(theme.variants.variant)
const orientations = Object.keys(theme.variants.orientation)

const attrs = reactive({
  variant: [theme.defaultVariants.variant]
})

const orientation = ref('vertical' as keyof typeof theme.variants.orientation)

const authors = [{
  name: 'Employee',
  description: 'Blog editor',
  avatar: { src: '/avatar/employee.png' },
  to: 'https://github.com/bx-shef',
  target: '_blank'
}]
</script>

<template>
  <PlaygroundPage>
    <template #controls>
      <B24Select
        v-model="attrs.variant"
        class="w-32"
        :items="variants"
        multiple
        placeholder="Variant"
        size="xs"
      />
      <B24Select v-model="orientation" class="w-44" :items="orientations" placeholder="Orientation" size="xs" />
    </template>

    <Matrix v-slot="props" :attrs="attrs" class="gap-4" :class="orientation === 'horizontal' ? 'flex-col' : ''">
      <B24BlogPost
        title="Bitrix24 UI"
        description="Components on the Bitrix24 air design system for Nuxt and Vue: forms, overlays, pages, chat and more."
        image="/bg/edge-dark-v1.jpg"
        to="https://github.com/bx-shef/b24-ui"
        target="_blank"
        date="2026-11-25"
        badge="Release"
        :authors="authors"
        :orientation="orientation"
        v-bind="props"
        class="data-[orientation=vertical]:w-96"
      />
    </Matrix>
  </PlaygroundPage>
</template>
