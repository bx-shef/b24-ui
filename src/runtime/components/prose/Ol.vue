<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/prose/ol'
import type { ComponentConfig } from '../../types/tv'

type ProseOl = ComponentConfig<typeof theme, AppConfig, 'ol', 'b24ui.prose'>

export interface ProseOlProps {
  class?: any
  b24ui?: ProseOl['slots']
}

export interface ProseOlSlots {
  default(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { omitObjectAttrs } from '../../utils'
import { computed } from 'vue'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../../composables/useComponentProps'
import { tv } from '../../utils/tv'

defineOptions({ inheritAttrs: false })

const _props = defineProps<ProseOlProps>()

defineSlots<ProseOlSlots>()

const props = useComponentProps('prose.ol', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ProseOl['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.ol)())
</script>

<template>
  <ol v-bind="omitObjectAttrs($attrs)" data-slot="base" :class="b24ui.base({ class: [props.b24ui?.base, props.class] })">
    <slot />
  </ol>
</template>
