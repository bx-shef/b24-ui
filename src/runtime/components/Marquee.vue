<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/marquee'
import type { ComponentConfig } from '../types/tv'

type Marquee = ComponentConfig<typeof theme, AppConfig, 'marquee'>

export interface MarqueeProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  /**
   * Pause the marquee on hover.
   * @defaultValue false
   */
  pauseOnHover?: boolean
  /**
   * Reverse the direction of the marquee.
   * @defaultValue false
   */
  reverse?: boolean
  /**
   * The orientation of the marquee.
   * @defaultValue 'horizontal'
   */
  orientation?: Marquee['variants']['orientation']
  /**
   * The number of times the marquee should repeat.
   * @defaultValue 4
   */
  repeat?: number
  /**
   * Display an overlay on the marquee.
   * @defaultValue true
   */
  overlay?: boolean
  class?: any
  b24ui?: Marquee['slots']
}

export interface MarqueeSlots {
  default?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Primitive } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps, useComponentTheme } from '../composables/useComponentProps'
import { tv } from '../utils/tv'

const _props = withDefaults(defineProps<MarqueeProps>(), {
  orientation: 'horizontal',
  repeat: 4,
  overlay: true
})
defineSlots<MarqueeSlots>()

const props = useComponentProps('marquee', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as Marquee['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.marquee)({
  pauseOnHover: props.pauseOnHover,
  orientation: props.orientation,
  reverse: props.reverse,
  overlay: props.overlay
}))
</script>

<template>
  <Primitive :as="props.as" :data-orientation="props.orientation" data-slot="root" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <div v-for="i in props.repeat" :key="i" data-slot="content" :class="b24ui.content({ class: [props.b24ui?.content] })">
      <slot />
    </div>
  </Primitive>
</template>
