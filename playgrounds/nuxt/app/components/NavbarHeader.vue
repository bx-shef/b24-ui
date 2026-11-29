<script setup lang="ts">
import { useRoute, useRouter } from '#imports'
import { normalizePath, upperName } from '../utils'

const route = useRoute()
const router = useRouter()

defineProps<{
  to?: string
}>()

const componentName = computed(() => normalizePath(route.path).split('/').filter(Boolean).pop() ?? '')

const title = computed(() => {
  if (componentName.value.includes('prose')) {
    return 'Prose'
  }
  return upperName(componentName.value)
})

const components = inject<{ to: string, label: string }[]>('components')

const index = computed(() => components?.findIndex(component => normalizePath(component.to) === normalizePath(route.path)) ?? -1)

function navigate(index: number) {
  router.push(components?.[index]?.to as string)
}

defineShortcuts({
  j: () => navigate(index.value + 1),
  k: () => navigate(index.value - 1)
})
</script>

<template>
  <div class="flex flex-row items-center justify-start pe-2">
    <B24FieldGroup size="sm">
      <B24Button
        icon="i-bx24-outline-chevron-left-l"
        color="air-secondary-accent"
        :disabled="index === 0"
        @click="navigate(index - 1)"
      />
      <B24Button
        icon="i-bx24-outline-chevron-right-l"
        color="air-secondary-accent"
        :disabled="index === (components?.length ?? 0) - 1"
        @click="navigate(index + 1)"
      />
    </B24FieldGroup>

    <ProseH1 class="text-label leading-7 font-(--ui-font-weight-semi-bold) mb-0 ms-3 max-lg:text-(length:--ui-font-size-4xl)">
      {{ title }}
    </ProseH1>

    <B24Button
      icon="i-bx24-outline-go-to-l"
      :to="to || `https://bitrix24.github.io/b24ui/docs/components/${componentName}/`"
      target="_blank"
      color="air-tertiary"
    />
  </div>
</template>
