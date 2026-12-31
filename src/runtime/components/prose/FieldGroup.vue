<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig } from '../../types/tv'
import theme from '#build/b24ui/prose/field-group'

type ProseFieldGroup = ComponentConfig<typeof theme, AppConfig, 'fieldGroup', 'b24ui.prose'>

export interface ProseFieldGroupProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  class?: any
  b24ui?: { base?: any }
}

export interface ProseFieldGroupSlots {
  default(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Primitive } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps, useComponentTheme } from '../../composables/useComponentProps'
import { isUnsafeAs } from '../../utils'
import { tv } from '../../utils/tv'

const _props = defineProps<ProseFieldGroupProps>()

defineSlots<ProseFieldGroupSlots>()

const props = useComponentProps('prose.fieldGroup', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as ProseFieldGroup['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.fieldGroup))
</script>

<template>
  <Primitive :as="typeof props.as === 'string' && !isUnsafeAs(props.as) ? props.as : undefined" :class="b24ui().base({ class: [props.b24ui?.base, props.class] })">
    <slot />
  </Primitive>
</template>
