<script lang="ts">
import type { IconProps } from '../../components/Icon.vue'
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon as IconifyIcon, iconLoaded } from '@iconify/vue'
import { isIconName, isUnsafeIcon } from '../../utils'

const props = defineProps<IconProps>()

// `i-bx24-outline-check-l` → `bx24-outline-check-l`, which @iconify/vue reads as prefix `bx24`
const icon = computed(() => isIconName(props.name) ? props.name.replace(/^i-/, '') : '')

const mode = computed(() => props.mode === 'css' ? 'style' : props.mode)

// `@iconify/vue` resolves icon data in `setup()` only with `ssr`; opt in for icons already registered
// (`addCollection(bx24)` from `@bxshefby/icons-json`), the rest load on mount.
const ssr = computed(() => !!icon.value && iconLoaded(icon.value))
</script>

<template>
  <IconifyIcon
    v-if="icon"
    :icon="icon"
    :mode="mode"
    :width="size"
    :height="size"
    :ssr="ssr"
  />
  <component :is="name" v-else-if="typeof name !== 'string' && name && !isUnsafeIcon(name)" />
</template>
