<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/prose/table'
import type { ComponentConfig } from '../../types/tv'

type ProseTable = ComponentConfig<typeof theme, AppConfig, 'table', 'b24ui.prose'>

export interface ProseTableProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  /** Tab order of the wrapper. */
  tabindex?: number | string
  /**
   * @defaultValue true
   */
  rounded?: boolean
  /**
   * @defaultValue true
   */
  zebra?: boolean
  /**
   * @defaultValue false
   */
  rowHover?: boolean
  /**
   * @defaultValue false
   */
  bordered?: boolean
  class?: any
  b24ui?: ProseTable['slots']
}

export interface ProseTableSlots {
  default(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useResizeObserver } from '@vueuse/core'
import { useAppConfig } from '#imports'
import { useComponentProps, useComponentTheme } from '../../composables/useComponentProps'
import { tv } from '../../utils/tv'
import B24TableWrapper from './../TableWrapper.vue'

defineOptions({ inheritAttrs: false })

const _props = withDefaults(defineProps<ProseTableProps>(), {
  as: 'div',
  rounded: true,
  zebra: true,
  rowHover: true,
  bordered: true
})

defineSlots<ProseTableSlots>()

const props = useComponentProps('prose.table', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as ProseTable['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.table)())
const rootClass = computed(() => b24ui.value.root({ class: [props.b24ui?.root, props.class] }))

const table = useTemplateRef<HTMLTableElement>('table')
const wrapper = computed(() => table.value?.parentElement)
const overflowing = ref(false)

function updateOverflow() {
  const el = wrapper.value
  overflowing.value = !!el && el.clientWidth > 0 && el.scrollWidth > el.clientWidth
    && ['auto', 'scroll'].includes(getComputedStyle(el).overflowX)
}

// Content and container resize independently. A class override can also disable scrolling.
useResizeObserver([wrapper, table], updateOverflow)
watch(rootClass, updateOverflow, { flush: 'post' })
</script>

<template>
  <B24TableWrapper
    :as="props.as"
    :tabindex="props.tabindex ?? (overflowing ? 0 : undefined)"
    data-slot="root"
    :class="rootClass"
    :zebra="props.zebra"
    :row-hover="props.rowHover"
    :rounded="props.rounded"
    :bordered="props.bordered"
    size="lg"
  >
    <table ref="table" data-slot="base" :class="b24ui.base({ class: props.b24ui?.base })">
      <slot />
    </table>
  </B24TableWrapper>
</template>
