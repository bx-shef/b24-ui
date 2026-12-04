<script lang="ts">
import type { IconProp } from '../types/icons'

export interface IconProps {
  /**
   * An Iconify name — `i-bx24-outline-check-l` or `bx24:outline-check-l` (Bitrix24 collection `bx24`)
   * — or an icon component (`@bitrix24/b24icons-vue`).
   * Anything else renders nothing.
   * @IconComponent
   */
  name: IconProp
  /**
   * `svg` renders an inline `<svg>`, `css` a `<span>` with the icon as a CSS mask.
   * Defaults to the `@nuxt/icon` setting (`icon.mode`).
   */
  mode?: 'svg' | 'css'
  /** Width and height; defaults to the `@nuxt/icon` setting (`icon.size`). Usually set with a `size-*` class. */
  size?: string | number
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { useForwardProps } from 'reka-ui'
import NuxtIcon from '@nuxt/icon/runtime/components/index.js'
import { isIconName, isUnsafeIcon } from '../utils'

const props = defineProps<IconProps>()

const iconProps = useForwardProps(computed(() => ({ mode: props.mode, size: props.size })))
</script>

<template>
  <NuxtIcon v-if="isIconName(name)" :name="name" v-bind="iconProps" />
  <component :is="name" v-else-if="typeof name !== 'string' && name && !isUnsafeIcon(name)" />
</template>
