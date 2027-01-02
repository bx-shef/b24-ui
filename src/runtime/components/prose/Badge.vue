<script lang="ts">
import type { AvatarProps } from '../Avatar.vue'
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/prose/badge'
import type { ComponentConfig } from '../../types/tv'

type ProseBadge = ComponentConfig<typeof theme, AppConfig, 'badge', 'b24ui.prose'>

const avatarKeys = ['src', 'alt', 'icon', 'text', 'size', 'color', 'class', 'b24ui'] as const satisfies readonly (keyof AvatarProps)[]

export interface ProseBadgeProps {
  avatar?: Pick<AvatarProps, typeof avatarKeys[number]>
  class?: any
  b24ui?: { base?: any }
}

export interface ProseBadgeSlots {
  default(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { omitObjectAttrs } from '../../utils'
import { computed } from 'vue'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../../composables/useComponentProps'
import { tv } from '../../utils/tv'
import B24Badge from '../Badge.vue'

defineOptions({ inheritAttrs: false })

const _props = defineProps<ProseBadgeProps>()

defineSlots<ProseBadgeSlots>()

const props = useComponentProps('prose.badge', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ProseBadge['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.badge))

function badgeAttrs(input: Record<string, unknown>) {
  const attrs = omitObjectAttrs(input)
  const avatar = props.avatar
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
