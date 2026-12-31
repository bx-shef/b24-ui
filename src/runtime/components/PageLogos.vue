<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/page-logos'
import type { MarqueeProps } from './Marquee.vue'
import type { ComponentConfig } from '../types/tv'

type PageLogos = ComponentConfig<typeof theme, AppConfig, 'pageLogos'>

type PageLogosItem = {
  src: string
  alt: string
} | string

export interface PageLogosProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any | { root?: any, title?: any }
  title?: string
  items?: PageLogosItem[]
  marquee?: boolean | MarqueeProps
  class?: any
  b24ui?: PageLogos['slots']
}

export interface PageLogosSlots {
  default?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Primitive } from 'reka-ui'
import { createReusableTemplate } from '@vueuse/core'
import { useAppConfig } from '#imports'
import { useComponentProps, useComponentTheme } from '../composables/useComponentProps'
import { resolveAs } from '../utils'
import { tv } from '../utils/tv'
import B24Marquee from './Marquee.vue'
import B24Avatar from './Avatar.vue'
import B24Icon from './Icon.vue'

defineOptions({ inheritAttrs: false })

const [DefineCreateItemTemplate, ReuseCreateItemTemplate] = createReusableTemplate()

const _props = withDefaults(defineProps<PageLogosProps>(), {
  marquee: false
})
const slots = defineSlots<PageLogosSlots>()

const props = useComponentProps('pageLogos', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as PageLogos['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const as = computed(() => resolveAs(props.as, { root: 'div', title: 'h2' }))

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.pageLogos)())
</script>

<template>
  <DefineCreateItemTemplate>
    <slot v-if="!!slots.default" />
    <template v-else-if="props.items?.length">
      <template v-for="(item, index) in props.items" :key="index">
        <B24Avatar
          v-if="typeof item === 'object'"
          :src="item.src"
          :alt="item.alt"
          data-slot="logo"
          :class="b24ui.logo({ class: props.b24ui?.logo })"
        />
        <B24Icon
          v-else
          :name="item"
          data-slot="logo"
          :class="b24ui.logo({ class: props.b24ui?.logo })"
        />
      </template>
    </template>
  </DefineCreateItemTemplate>

  <Primitive :as="as.root" data-slot="root" v-bind="$attrs" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <Primitive v-if="props.title" :as="as.title" data-slot="title" :class="b24ui.title({ class: props.b24ui?.title })">
      {{ props.title }}
    </Primitive>

    <B24Marquee
      v-if="props.marquee"
      v-bind="typeof props.marquee === 'object' ? props.marquee : {}"
      data-slot="logos"
      :class="b24ui.logos({ class: props.b24ui?.logos, marquee: true })"
    >
      <ReuseCreateItemTemplate :items="props.items" />
    </B24Marquee>
    <div v-else data-slot="logos" :class="b24ui.logos({ class: props.b24ui?.logos })">
      <ReuseCreateItemTemplate :items="props.items" />
    </div>
  </Primitive>
</template>
