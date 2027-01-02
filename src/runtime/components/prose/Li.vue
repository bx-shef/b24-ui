<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/prose/li'
import type { ComponentConfig } from '../../types/tv'

type ProseLi = ComponentConfig<typeof theme, AppConfig, 'li', 'b24ui.prose'>

export interface ProseLiProps {
  class?: any
  b24ui?: ProseLi['slots']
}

export interface ProseLiSlots {
  default(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { omitObjectAttrs } from '../../utils'
import { computed } from 'vue'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../../composables/useComponentProps'
import { tv } from '../../utils/tv'

defineOptions({ inheritAttrs: false })

const _props = defineProps<ProseLiProps>()

defineSlots<ProseLiSlots>()

const props = useComponentProps('prose.li', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ProseLi['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.li)())
</script>

<template>
  <li v-bind="omitObjectAttrs($attrs)" data-slot="base" :class="b24ui.base({ class: [props.b24ui?.base, props.class] })">
    <slot />
  </li>
</template>
