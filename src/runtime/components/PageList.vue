<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/page-list'
import type { ComponentConfig } from '../types/tv'

type PageList = ComponentConfig<typeof theme, AppConfig, 'pageList'>

export interface PageListProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  divide?: boolean
  class?: any
  b24ui?: { root?: any, base?: any }
}

export interface PageListSlots {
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

const _props = withDefaults(defineProps<PageListProps>(), {
  divide: false
})
defineSlots<PageListSlots>()

const props = useComponentProps('pageList', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as PageList['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, layoutTheme(appConfig.b24ui?.pageList)))
</script>

<template>
  <Primitive :as="props.as" role="list" :class="b24ui().root({ class: [props.b24ui?.root ?? props.b24ui?.base, props.class], divide: props.divide })">
    <slot />
  </Primitive>
</template>
