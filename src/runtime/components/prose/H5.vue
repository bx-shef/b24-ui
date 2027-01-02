<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/prose/h5'
import type { ComponentConfig } from '../../types/tv'

type ProseH5 = ComponentConfig<typeof theme, AppConfig, 'h5', 'b24ui.prose'>

export interface ProseH5Props {
  id?: string
  /**
   * @defaultValue 'default'
   */
  accent?: ProseH5['variants']['accent']
  class?: any
  b24ui?: ProseH5['slots']
}

export interface ProseH5Slots {
  default(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { omitObjectAttrs } from '../../utils'
import { computed } from 'vue'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../../composables/useComponentProps'
import { tv } from '../../utils/tv'

defineOptions({ inheritAttrs: false })

const _props = withDefaults(defineProps<ProseH5Props>(), {
  accent: 'default'
})

defineSlots<ProseH5Slots>()

const props = useComponentProps('prose.h5', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ProseH5['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.h5)({
  accent: props.accent
}))
</script>

<template>
  <h5
    v-bind="omitObjectAttrs($attrs)"
    :id="props.id"
    data-slot="base"
    :class="b24ui.base({ class: [props.b24ui?.base, props.class] })"
  >
    <slot />
  </h5>
</template>
