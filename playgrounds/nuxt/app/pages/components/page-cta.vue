<script setup lang="ts">
import theme from '#build/b24ui/page-cta'

const variants = Object.keys(theme.variants.variant)
const orientations = Object.keys(theme.variants.orientation)

const attrs = reactive({
  variant: [theme.defaultVariants.variant]
})

const orientation = ref('vertical' as keyof typeof theme.variants.orientation)
const reverse = ref(false)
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
      <B24Switch v-model="reverse" label="Reverse" size="xs" />
    </template>

    <Matrix v-slot="props" :attrs="attrs" class="flex-col gap-4">
      <B24PageCTA
        title="Ready to move your team to Bitrix24?"
        description="Tasks, CRM, chats and calls in one window. Invite your colleagues in a day and start working together."
        :links="[{
          label: 'Start building',
          to: 'https://bitrix24.github.io/b24ui/docs/getting-started/',
          target: '_blank',
          color: 'air-primary'
        }, {
          label: 'View on GitHub',
          to: 'https://github.com/bx-shef/b24-ui',
          target: '_blank',
          color: 'air-tertiary'
        }]"
        :orientation="orientation"
        :reverse="reverse"
        v-bind="props"
      >
        <Placeholder v-if="orientation === 'horizontal'" class="size-full min-h-48" />
      </B24PageCTA>
    </Matrix>
  </PlaygroundPage>
</template>
