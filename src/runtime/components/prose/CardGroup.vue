<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig } from '../../types/tv'
import theme from '#build/b24ui/prose/card-group'

type ProseCardGroup = ComponentConfig<typeof theme, AppConfig, 'cardGroup', 'b24ui.prose'>

export interface ProseCardGroupProps {
  class?: any
  b24ui?: { base?: any }
}

export interface ProseCardGroupSlots {
  default(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { omitObjectAttrs } from '../../utils'
import { computed } from 'vue'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../../composables/useComponentProps'
import { tv } from '../../utils/tv'

defineOptions({ inheritAttrs: false })

const _props = defineProps<ProseCardGroupProps>()

defineSlots<ProseCardGroupSlots>()

const props = useComponentProps('prose.cardGroup', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ProseCardGroup['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.cardGroup))
</script>

<template>
  <div v-bind="omitObjectAttrs($attrs)" :class="b24ui().base({ class: [props.b24ui?.base, props.class] })">
    <slot />
  </div>
</template>
