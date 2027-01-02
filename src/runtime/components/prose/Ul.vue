<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/prose/ul'
import type { ComponentConfig } from '../../types/tv'

type ProseUl = ComponentConfig<typeof theme, AppConfig, 'ul', 'b24ui.prose'>

export interface ProseUlProps {
  class?: any
  b24ui?: ProseUl['slots']
}

export interface ProseUlSlots {
  default(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { omitObjectAttrs } from '../../utils'
import { computed } from 'vue'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../../composables/useComponentProps'
import { tv } from '../../utils/tv'

defineOptions({ inheritAttrs: false })

const _props = defineProps<ProseUlProps>()

defineSlots<ProseUlSlots>()

const props = useComponentProps('prose.ul', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ProseUl['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.ul)())
</script>

<template>
  <ul v-bind="omitObjectAttrs($attrs)" data-slot="base" :class="b24ui.base({ class: [props.b24ui?.base, props.class] })">
    <slot />
  </ul>
</template>
