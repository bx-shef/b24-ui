<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/prose/strong'
import type { ComponentConfig } from '../../types/tv'

type ProseStrong = ComponentConfig<typeof theme, AppConfig, 'strong', 'b24ui.prose'>

export interface ProseStrongProps {
  class?: any
  b24ui?: ProseStrong['slots']
}

export interface ProseStrongSlots {
  default(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { omitObjectAttrs } from '../../utils'
import { computed } from 'vue'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../../composables/useComponentProps'
import { tv } from '../../utils/tv'

defineOptions({ inheritAttrs: false })

const _props = defineProps<ProseStrongProps>()

defineSlots<ProseStrongSlots>()

const props = useComponentProps('prose.strong', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ProseStrong['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.strong)())
</script>

<template>
  <strong v-bind="omitObjectAttrs($attrs)" data-slot="base" :class="b24ui.base({ class: [props.b24ui?.base, props.class] })">
    <slot />
  </strong>
</template>
