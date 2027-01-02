<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig } from '../../types/tv'
import theme from '#build/b24ui/prose/tabs-item'

type ProseTabsItem = ComponentConfig<typeof theme, AppConfig, 'tabsItem', 'b24ui.prose'>

export interface ProseTabsItemProps {
  label: string
  description?: string
  class?: any
  b24ui?: { base?: any }
}

export interface ProseTabsItemSlots {
  default(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { omitObjectAttrs } from '../../utils'
import { computed } from 'vue'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../../composables/useComponentProps'
import { tv } from '../../utils/tv'

defineOptions({ inheritAttrs: false })

const _props = defineProps<ProseTabsItemProps>()

defineSlots<ProseTabsItemSlots>()

const props = useComponentProps('prose.tabsItem', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ProseTabsItem['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.tabsItem))
</script>

<template>
  <div v-bind="omitObjectAttrs($attrs)" :class="b24ui().base({ class: [props.b24ui?.base, props.class] })">
    <slot>
      {{ props.description }}
    </slot>
  </div>
</template>
