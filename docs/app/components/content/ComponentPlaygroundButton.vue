<script setup lang="ts">
const { track } = useAnalytics()

const props = defineProps<{
  to: string
  component: string
  source: string
}>()
</script>

<template>
  <B24Tooltip text="Открыть в песочнице" :content="{ side: 'right' }">
    <B24Button
      :to="props.to"
      external
      target="_blank"
      icon="i-bx24-outline-play-l"
      size="sm"
      class="absolute -bottom-[13px] -right-[13px] z-1 rounded-full lg:opacity-0 lg:group-hover/component:opacity-100 lg:focus-visible:opacity-100 ring-muted transition-opacity duration-200"
      aria-label="Открыть в песочнице"
      @click="track('Playground Opened', { component: props.component, source: props.source })"
    />
  </B24Tooltip>
</template>
