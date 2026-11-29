<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/page-hero'
import type { ButtonProps } from './Button.vue'
import type { ComponentConfig } from '../types/tv'

type PageHero = ComponentConfig<typeof theme, AppConfig, 'pageHero'>

export interface PageHeroProps {
  /** Root element. Defaults to div. */
  as?: any
  title?: string
  description?: string
  links?: ButtonProps[]
  class?: any
  b24ui?: PageHero['slots']
}

export interface PageHeroSlots {
  title?(props?: {}): VNode[]
  description?(props?: {}): VNode[]
  links?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Primitive } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps } from '../composables/useComponentProps'
import { tv } from '../utils/tv'
import B24Button from './Button.vue'
import ProseH1 from './prose/H1.vue'
import ProseP from './prose/P.vue'

const _props = defineProps<PageHeroProps>()
const slots = defineSlots<PageHeroSlots>()
const props = useComponentProps('pageHero', _props)
const appConfig = useAppConfig() as PageHero['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv({ extend: theme, ...(appConfig.b24ui?.pageHero || {}) })())
</script>

<template>
  <Primitive :as="props.as || 'div'" data-slot="root" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <ProseH1 v-if="props.title || slots.title" data-slot="title" :class="b24ui.title({ class: props.b24ui?.title })">
      <slot name="title">{{ props.title }}</slot>
    </ProseH1>
    <ProseP v-if="props.description || slots.description" data-slot="description" :class="b24ui.description({ class: props.b24ui?.description })">
      <slot name="description">{{ props.description }}</slot>
    </ProseP>
    <div v-if="props.links?.length || slots.links" data-slot="links" :class="b24ui.links({ class: props.b24ui?.links })">
      <slot name="links">
        <B24Button v-for="(link, index) in props.links" :key="index" size="xl" v-bind="link" />
      </slot>
    </div>
  </Primitive>
</template>
