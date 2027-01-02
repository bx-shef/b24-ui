<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/dashboard-toolbar'
import type { ComponentConfig } from '../types/tv'

type DashboardToolbar = ComponentConfig<typeof theme, AppConfig, 'dashboardToolbar'>

export interface DashboardToolbarProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  class?: any
  b24ui?: DashboardToolbar['slots']
}

export interface DashboardToolbarSlots {
  default?(props?: {}): VNode[]
  start?(props?: {}): VNode[]
  left?(props?: {}): VNode[]
  end?(props?: {}): VNode[]
  right?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Primitive } from 'reka-ui'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { tv } from '../utils/tv'

const _props = defineProps<DashboardToolbarProps>()

const slots = defineSlots<DashboardToolbarSlots>()

const props = useComponentProps('dashboardToolbar', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as DashboardToolbar['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.dashboardToolbar)())
</script>

<template>
  <Primitive :as="props.as" data-slot="root" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <slot>
      <div data-slot="left" :class="b24ui.left({ class: [props.b24ui?.left, b24ui.start({ class: props.b24ui?.start })] })">
        <slot :name="slots.start ? 'start' : 'left'" />
      </div>

      <div data-slot="right" :class="b24ui.right({ class: [props.b24ui?.right, b24ui.end({ class: props.b24ui?.end })] })">
        <slot :name="slots.end ? 'end' : 'right'" />
      </div>
    </slot>
  </Primitive>
</template>
