<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/stat'
import type { ComponentConfig } from '../types/tv'

type Stat = ComponentConfig<typeof theme, AppConfig, 'stat'>

export interface StatProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  /** The name of the metric. */
  label?: string
  /** The value of the metric, with its unit. */
  value?: string | number
  /** A note under the value, for example a second number. */
  hint?: string
  /** The direction of the change: an arrow next to the value. */
  trend?: 'up' | 'down'
  /**
   * @defaultValue 'md'
   */
  size?: Stat['variants']['size']
  class?: any
  b24ui?: Stat['slots']
}

export interface StatSlots {
  label?(props?: {}): VNode[]
  value?(props?: {}): VNode[]
  trend?(props?: {}): VNode[]
  hint?(props?: {}): VNode[]
  default?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Primitive } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps, useComponentTheme } from '../composables/useComponentProps'
import { tv } from '../utils/tv'

const _props = defineProps<StatProps>()
const slots = defineSlots<StatSlots>()

const props = useComponentProps('stat', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as Stat['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.stat)({
  size: props.size,
  trend: props.trend
}))
</script>

<template>
  <Primitive :as="props.as" data-slot="root" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <div v-if="props.label || !!slots.label" data-slot="label" :class="b24ui.label({ class: props.b24ui?.label })">
      <slot name="label">
        {{ props.label }}
      </slot>
    </div>

    <div data-slot="body" :class="b24ui.body({ class: props.b24ui?.body })">
      <div data-slot="value" :class="b24ui.value({ class: props.b24ui?.value })">
        <slot name="value">
          {{ props.value }}
        </slot>
      </div>

      <span v-if="props.trend || !!slots.trend" data-slot="trend" :class="b24ui.trend({ class: props.b24ui?.trend })">
        <slot name="trend">
          <svg
            data-slot="trendIcon"
            :class="b24ui.trendIcon({ class: props.b24ui?.trendIcon })"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path v-if="props.trend === 'up'" d="M3 10l5-5 5 5" />
            <path v-else d="M3 6l5 5 5-5" />
          </svg>
        </slot>
      </span>
    </div>

    <div v-if="props.hint || !!slots.hint" data-slot="hint" :class="b24ui.hint({ class: props.b24ui?.hint })">
      <slot name="hint">
        {{ props.hint }}
      </slot>
    </div>

    <slot />
  </Primitive>
</template>
