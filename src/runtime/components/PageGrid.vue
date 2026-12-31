<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/page-grid'
import type { ComponentConfig } from '../types/tv'

type PageGrid = ComponentConfig<typeof theme, AppConfig, 'pageGrid'>

export interface PageGridProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  class?: any
  b24ui?: { root?: any, base?: any }
}

export interface PageGridSlots {
  default?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Primitive } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps, useComponentTheme } from '../composables/useComponentProps'
import { layoutTheme } from '../utils/layoutTheme'
import { tv } from '../utils/tv'

const _props = defineProps<PageGridProps>()

defineSlots<PageGridSlots>()

const props = useComponentProps('pageGrid', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as PageGrid['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, layoutTheme(appConfig.b24ui?.pageGrid)))
</script>

<template>
  <Primitive :as="props.as" :class="b24ui().root({ class: [props.b24ui?.root ?? props.b24ui?.base, props.class] })">
    <slot />
  </Primitive>
</template>
