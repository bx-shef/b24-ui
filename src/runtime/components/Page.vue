<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/page'
import type { ComponentConfig } from '../types/tv'

type Page = ComponentConfig<typeof theme, AppConfig, 'page'>

export interface PageProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  class?: any
  b24ui?: Page['slots']
}

export interface PageSlots {
  start?(props?: {}): VNode[]
  left?(props?: {}): VNode[]
  default?(props?: {}): VNode[]
  end?(props?: {}): VNode[]
  right?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed, onBeforeUpdate, shallowRef } from 'vue'
import { Primitive, Slot } from 'reka-ui'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { tv } from '../utils/tv'

const _props = defineProps<PageProps>()
const slots = defineSlots<PageSlots>()

const props = useComponentProps('page', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as Page['AppConfig']

const hasLeft = shallowRef(!!(slots.start || slots.left))
const hasRight = shallowRef(!!(slots.end || slots.right))

onBeforeUpdate(() => {
  hasLeft.value = !!(slots.start || slots.left)
  hasRight.value = !!(slots.end || slots.right)
})

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.page)({
  left: hasLeft.value,
  right: hasRight.value
}))
</script>

<template>
  <Primitive :as="props.as" data-slot="root" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <Slot v-if="!!(slots.start || slots.left)" data-slot="left" :class="b24ui.left({ class: [props.b24ui?.left, b24ui.start({ class: props.b24ui?.start })] })">
      <slot :name="slots.start ? 'start' : 'left'" />
    </Slot>

    <div data-slot="center" :class="b24ui.center({ class: props.b24ui?.center })">
      <slot />
    </div>

    <Slot v-if="!!(slots.end || slots.right)" data-slot="right" :class="b24ui.right({ class: [props.b24ui?.right, b24ui.end({ class: props.b24ui?.end })] })">
      <slot :name="slots.end ? 'end' : 'right'" />
    </Slot>
  </Primitive>
</template>
