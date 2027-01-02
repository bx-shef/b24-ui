<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/prose/code'
import type { ComponentConfig } from '../../types/tv'

type ProseCode = ComponentConfig<typeof theme, AppConfig, 'code', 'b24ui.prose'>

export interface ProseCodeProps {
  /**
   * @defaultValue 'air-secondary'
   */
  color?: ProseCode['variants']['color']
  class?: any
  b24ui?: ProseCode['slots']
}

export interface ProseCodeSlots {
  default(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { omitObjectAttrs } from '../../utils'
import { computed } from 'vue'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../../composables/useComponentProps'
import { tv } from '../../utils/tv'

defineOptions({ inheritAttrs: false })

const _props = defineProps<ProseCodeProps>()

defineSlots<ProseCodeSlots>()

const props = useComponentProps('prose.code', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ProseCode['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.code)({
  color: props.color
}))
</script>

<template>
  <code
    v-bind="omitObjectAttrs($attrs)"
    data-slot="base"
    :class="b24ui.base({ class: [props.b24ui?.base, props.class] })"
  ><slot /></code>
</template>
