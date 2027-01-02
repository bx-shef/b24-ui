<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/prose/accordion'
import type { IconProp } from '../../types/icons'
import type { AccordionProps } from '../Accordion.vue'
import type { ComponentConfig } from '../../types/tv'

type ProseAccordion = ComponentConfig<typeof theme, AppConfig, 'accordion', 'b24ui.prose'>

export interface ProseAccordionProps {
  defaultValue?: string | string[]
  type?: 'single' | 'multiple'
  class?: any
  b24ui?: ProseAccordion['slots'] & AccordionProps['b24ui']
}

export interface ProseAccordionSlots {
  default(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed, ref, onBeforeUpdate } from 'vue'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../../composables/useComponentProps'
import { omitObjectAttrs, omit, transformUI } from '../../utils'
import { tv } from '../../utils/tv'
import B24Accordion from '../Accordion.vue'

defineOptions({ inheritAttrs: false })

const _props = withDefaults(defineProps<ProseAccordionProps>(), {
  type: 'multiple'
})
const model = defineModel<string | string[]>()
const slots = defineSlots<ProseAccordionSlots>()

const props = useComponentProps('prose.accordion', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ProseAccordion['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.prose?.accordion))

const rerenderCount = ref(1)

const items = computed<{
  index: number
  label: string
  icon: IconProp
  component: any
}[]>(() => {
  // eslint-disable-next-line @typescript-eslint/no-unused-expressions
  rerenderCount.value
  return slots.default?.()?.flatMap(transformSlot).filter(Boolean) || []
})

function transformSlot(slot: any, index: number) {
  if (typeof slot.type === 'symbol') {
    return slot.children?.map(transformSlot)
  }

  return {
    index,
    label: slot.props?.label || `${index}`,
    description: slot.props?.description,
    icon: slot.props?.icon,
    component: slot
  }
}

onBeforeUpdate(() => rerenderCount.value++)
</script>

<template>
  <B24Accordion
    v-model="model"
    :default-value="props.defaultValue"
    :type="props.type"
    :items="items"
    :unmount-on-hide="false"
    :class="props.class"
    :b24ui="transformUI(b24ui(), props.b24ui)"
    v-bind="omitObjectAttrs(omit($attrs, ['items']))"
  >
    <template #content="{ item }">
      <component :is="item.component" />
    </template>
  </B24Accordion>
</template>
