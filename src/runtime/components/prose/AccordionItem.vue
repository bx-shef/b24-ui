<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { ComponentConfig } from '../../types/tv'
import theme from '#build/b24ui/prose/accordion-item'

type ProseAccordionItem = ComponentConfig<typeof theme, AppConfig, 'accordionItem', 'b24ui.prose'>

export interface ProseAccordionItemProps {
  label: string
  description?: string
  class?: any
  b24ui?: { base?: any }
}

export interface ProseAccordionItemSlots {
  default(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { omitObjectAttrs } from '../../utils'
import { computed } from 'vue'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../../composables/useComponentProps'
import { tv } from '../../utils/tv'

defineOptions({ inheritAttrs: false })

const _props = defineProps<ProseAccordionItemProps>()

defineSlots<ProseAccordionItemSlots>()

const props = useComponentProps('prose.accordionItem', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ProseAccordionItem['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.accordionItem))
</script>

<template>
  <div v-bind="omitObjectAttrs($attrs)" :class="b24ui().base({ class: [props.b24ui?.base, props.class] })">
    <slot>
      {{ props.description }}
    </slot>
  </div>
</template>
