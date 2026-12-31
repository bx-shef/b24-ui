<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/prose/badge'
import type { ComponentConfig } from '../../types/tv'

type ProseBadge = ComponentConfig<typeof theme, AppConfig, 'badge', 'b24ui.prose'>

export interface ProseBadgeProps {
  class?: any
  b24ui?: { base?: any }
}

export interface ProseBadgeSlots {
  default(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { useAppConfig } from '#imports'
import { useComponentProps, useComponentTheme } from '../../composables/useComponentProps'
import { tv } from '../../utils/tv'
import B24Badge from '../Badge.vue'
import type { AvatarProps } from '../Avatar.vue'

defineOptions({ inheritAttrs: false })

const _props = defineProps<ProseBadgeProps>()

defineSlots<ProseBadgeSlots>()

const props = useComponentProps('prose.badge', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as ProseBadge['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.badge))

const avatarKeys = ['src', 'alt', 'icon', 'text', 'size', 'color', 'class', 'b24ui'] as const satisfies readonly (keyof AvatarProps)[]

function badgeAttrs({ avatar, ...attrs }: Record<string, unknown>) {
  if (!avatar || typeof avatar !== 'object' || Array.isArray(avatar)) return attrs

  const values = avatar as AvatarProps
  return { ...attrs, avatar: Object.fromEntries(avatarKeys.filter(key => Object.hasOwn(values, key)).map(key => [key, values[key]])) }
}
</script>

<template>
  <B24Badge color="air-primary" v-bind="badgeAttrs($attrs)" :class="b24ui().base({ class: [props.b24ui?.base, props.class] })">
    <slot mdc-unwrap="p" />
  </B24Badge>
</template>
