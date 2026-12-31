<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/bar-list'
import type { ComponentConfig } from '../types/tv'

type BarList = ComponentConfig<typeof theme, AppConfig, 'barList'>

export interface BarListItem {
  /** The name of the row. */
  label: string
  /** The number the bar is drawn from. */
  value: number
  /** The text shown instead of the number, for example with a unit. */
  valueLabel?: string
  /**
   * The color of this bar: an `air-*` color, any CSS color or a CSS gradient.
   * Wins over the `color` prop and the `--b24ui-bar-list-color` / `--b24ui-bar-list-image` variables.
   */
  color?: string
  class?: any
  [key: string]: any
}

export interface BarListProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'ul'
   */
  as?: any
  /** The rows to compare. */
  items?: BarListItem[]
  /** The value of a full bar. Defaults to the largest value of `items`. */
  max?: number
  /** The unit shown after each value, when the item has no `valueLabel`. */
  unit?: string
  /**
   * @defaultValue 'air-primary'
   */
  color?: BarList['variants']['color']
  /**
   * @defaultValue 'md'
   */
  size?: BarList['variants']['size']
  class?: any
  b24ui?: BarList['slots']
}

export interface BarListSlots {
  label?(props: { item: BarListItem, index: number }): VNode[]
  value?(props: { item: BarListItem, index: number }): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Primitive } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps, useComponentTheme } from '../composables/useComponentProps'
import { tv } from '../utils/tv'

const _props = defineProps<BarListProps>()
defineSlots<BarListSlots>()

const props = useComponentProps('barList', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as BarList['AppConfig']

const top = computed(() => {
  if (props.max && props.max > 0) {
    return props.max
  }

  return Math.max(0, ...(props.items || []).map(item => Number(item.value) || 0))
})

function width(item: BarListItem) {
  const value = Number(item.value) || 0

  if (top.value <= 0 || value <= 0) {
    return '0%'
  }

  return `${Math.min(100, (value / top.value) * 100)}%`
}

// The `air-*` names resolve to the same tokens the `style-filled-*` classes of the `color` variants use.
const airColors: Record<string, string> = {
  'air-primary': 'var(--ui-color-design-filled-bg)',
  'air-primary-success': 'var(--ui-color-design-filled-success-bg)',
  'air-primary-alert': 'var(--ui-color-design-filled-alert-bg)',
  'air-primary-copilot': 'var(--ui-color-design-filled-copilot-bg)',
  'air-primary-warning': 'var(--ui-color-design-filled-warning-bg)'
}

// Item data can come from outside: a value that loads a resource (`url()`, `image-set()`, `image()`) or
// leaves the declaration is not a color, and is dropped.
const unsafeColor = /url\(|image(?:-set)?\(|[;{}<>\\]/i

/**
 * The CSS variables of one bar: a gradient goes to `--b24ui-bar-list-image`, anything else to
 * `--b24ui-bar-list-color`. Set on the bar itself, so they win over the list and the theme.
 */
function barColor(item: BarListItem): Record<string, string> {
  const color = typeof item.color === 'string' ? item.color.trim() : ''
  if (!color || unsafeColor.test(color)) {
    return {}
  }

  if (Object.hasOwn(airColors, color)) {
    return { '--b24ui-bar-list-color': airColors[color]!, '--b24ui-bar-list-image': 'none' }
  }

  if (/gradient\(/i.test(color)) {
    return { '--b24ui-bar-list-image': color }
  }

  return { '--b24ui-bar-list-color': color, '--b24ui-bar-list-image': 'none' }
}

function text(item: BarListItem) {
  if (item.valueLabel) {
    return item.valueLabel
  }

  const number = new Intl.NumberFormat('ru-RU').format(Number(item.value) || 0)

  return props.unit ? `${number} ${props.unit}` : number
}

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.barList)({
  color: props.color,
  size: props.size
}))
</script>

<template>
  <Primitive :as="props.as || 'ul'" data-slot="root" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <li v-for="(item, index) in props.items" :key="index" data-slot="item" :class="b24ui.item({ class: [props.b24ui?.item, item.class] })">
      <span data-slot="label" :class="b24ui.label({ class: props.b24ui?.label })">
        <slot name="label" :item="item" :index="index">{{ item.label }}</slot>
      </span>
      <span data-slot="value" :class="b24ui.value({ class: props.b24ui?.value })">
        <slot name="value" :item="item" :index="index">{{ text(item) }}</slot>
      </span>
      <span
        data-slot="track"
        role="meter"
        :aria-label="item.label"
        :aria-valuemin="0"
        :aria-valuemax="top"
        :aria-valuenow="Number(item.value) || 0"
        :class="b24ui.track({ class: props.b24ui?.track })"
      >
        <span data-slot="bar" :class="b24ui.bar({ class: props.b24ui?.bar })" :style="{ width: width(item), ...barColor(item) }" />
      </span>
    </li>
  </Primitive>
</template>
