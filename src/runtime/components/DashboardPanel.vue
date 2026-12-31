<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/dashboard-panel'
import type { UseResizableProps } from '../composables/useResizable'
import type { ComponentConfig } from '../types/tv'

type DashboardPanel = ComponentConfig<typeof theme, AppConfig, 'dashboardPanel'>

export interface DashboardPanelProps extends Pick<UseResizableProps, 'id' | 'maxSize' | 'defaultSize' | 'resizable'> {
  /**
   * The minimum size of the panel, in the `unit` of `DashboardGroup`.
   * @defaultValue 200 (px), 12.5 (rem), 15 (%)
   */
  minSize?: number
  class?: any
  b24ui?: DashboardPanel['slots']
}

export interface DashboardPanelSlots {
  'default'?(props?: {}): VNode[]
  'header'?(props?: {}): VNode[]
  'body'?(props?: {}): VNode[]
  'footer'?(props?: {}): VNode[]
  'resize-handle'?(props: { onMouseDown: (e: MouseEvent) => void, onTouchStart: (e: TouchEvent) => void, onDoubleClick: (e: MouseEvent) => void }): VNode[]
}
</script>

<script setup lang="ts">
import { computed, useId, toRef } from 'vue'
import { useAppConfig } from '#imports'
import { useComponentProps, useComponentTheme } from '../composables/useComponentProps'
import { useResizable, resolveResizableSizes } from '../composables/useResizable'
import { useDashboard, dashboardPanelSizes } from '../utils/dashboard'
import { tv } from '../utils/tv'
import B24DashboardResizeHandle from './DashboardResizeHandle.vue'

defineOptions({ inheritAttrs: false })

const _props = withDefaults(defineProps<DashboardPanelProps>(), {
  // `minSize` depends on the group's unit: `dashboardPanelSizes`.
  resizable: false
})
defineSlots<DashboardPanelSlots>()

const props = useComponentProps('dashboardPanel', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as DashboardPanel['AppConfig']
const dashboardContext = useDashboard({ storageKey: 'dashboard', unit: 'px' })

const id = `${dashboardContext.storageKey}-panel-${props.id || useId()}`

const { el, size, isDragging, onMouseDown, onTouchStart, onDoubleClick } = useResizable(id, toRef(() => ({
  ...dashboardContext,
  ...props,
  ...resolveResizableSizes(dashboardPanelSizes, dashboardContext.unit, {
    minSize: props.minSize,
    maxSize: props.maxSize,
    defaultSize: props.defaultSize
  })
})))

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.dashboardPanel)({
  size: !!size.value
}))
</script>

<template>
  <div
    :id="id"
    ref="el"
    v-bind="$attrs"
    :data-dragging="isDragging"
    data-slot="root"
    :class="b24ui.root({ class: [props.b24ui?.root, props.class] })"
    :style="[size ? { '--width': `${size}${dashboardContext.unit}` } : undefined]"
  >
    <slot>
      <slot name="header" />

      <div data-slot="body" :class="b24ui.body({ class: props.b24ui?.body })">
        <slot name="body" />
      </div>

      <slot name="footer" />
    </slot>
  </div>

  <slot name="resize-handle" :on-mouse-down="onMouseDown" :on-touch-start="onTouchStart" :on-double-click="onDoubleClick">
    <B24DashboardResizeHandle
      v-if="props.resizable"
      :aria-controls="id"
      data-slot="handle"
      :class="b24ui.handle({ class: props.b24ui?.handle })"
      @mousedown="onMouseDown"
      @touchstart="onTouchStart"
      @dblclick="onDoubleClick"
    />
  </slot>
</template>
