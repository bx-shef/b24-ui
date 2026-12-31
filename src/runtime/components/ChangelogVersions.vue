<!-- eslint-disable vue/block-tag-newline -->
<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { SpringOptions, UseScrollOptions } from 'motion-v'
import theme from '#build/b24ui/changelog-versions'
import type { ChangelogVersionProps, ChangelogVersionSlots } from './ChangelogVersion.vue'
import type { ComponentConfig } from '../types/tv'

type ChangelogVersions = ComponentConfig<typeof theme, AppConfig, 'changelogVersions'>

export interface ChangelogVersionsProps<T extends ChangelogVersionProps = ChangelogVersionProps> {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  versions?: T[]
  /**
   * Display an indicator bar on the left.
   * By default, the indicator will track the scroll of the page. (https://motion.dev/docs/vue-use-scroll#page-scroll)
   * @defaultValue true
   * @see https://motion.dev/docs/vue-use-scroll#api
   */
  indicator?: boolean | UseScrollOptions
  /**
   * Enable scrolling motion effect on the indicator bar.
   * `{ damping: 30, restDelta: 0.001 }`{lang="ts-type"}
   * @defaultValue true
   * @see https://motion.dev/docs/vue-transitions#spring
   */
  indicatorMotion?: boolean | SpringOptions
  class?: any
  b24ui?: ChangelogVersions['slots']
}

type ExtendSlotWithVersion<T extends ChangelogVersionProps, K extends keyof ChangelogVersionSlots>
  = Required<ChangelogVersionSlots>[K] extends (props: infer P) => VNode[]
    ? (props: P & { version: T }) => VNode[]
    : Required<ChangelogVersionSlots>[K]

export type ChangelogVersionsSlots<T extends ChangelogVersionProps = ChangelogVersionProps> = {
  [K in keyof ChangelogVersionSlots]?: ExtendSlotWithVersion<T, K>
} & {
  default?(props?: {}): VNode[]
  indicator?(props?: {}): VNode[]
}

</script>

<script setup lang="ts" generic="T extends ChangelogVersionProps">
import { computed } from 'vue'
import { Primitive } from 'reka-ui'
import { Motion, useScroll, useSpring, useTransform } from 'motion-v'
import { defu } from 'defu'
import { useAppConfig } from '#imports'
import { useComponentProps, useComponentTheme } from '../composables/useComponentProps'
import { omit } from '../utils'
import { tv } from '../utils/tv'
import B24ChangelogVersion from './ChangelogVersion.vue'

const _props = withDefaults(defineProps<ChangelogVersionsProps<T>>(), {
  indicator: true,
  indicatorMotion: true
})
const slots = defineSlots<ChangelogVersionsSlots<T>>()

const props = useComponentProps<ChangelogVersionsProps<T>>('changelogVersions', _props, theme)

const getProxySlots = () => omit(slots, ['default', 'indicator'])

const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as ChangelogVersions['AppConfig']

const springOptions = computed(() => defu(typeof props.indicatorMotion === 'object' ? props.indicatorMotion : {}, { damping: 30, restDelta: 0.001 }))
const scrollOptions = computed(() => typeof props.indicator === 'object' ? props.indicator : {})

const { scrollYProgress } = useScroll(scrollOptions.value)
const y = useSpring(scrollYProgress, springOptions)
const height = useTransform(() => `${Number(y.get()) * 100}%`)

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.changelogVersions)())
</script>

<template>
  <Primitive :as="props.as" data-slot="root" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <div v-if="!!props.indicator || !!slots.indicator" data-slot="indicator" :class="b24ui.indicator({ class: props.b24ui?.indicator })">
      <slot name="indicator">
        <Motion v-if="!!props.indicatorMotion" data-slot="beam" :class="b24ui.beam({ class: props.b24ui?.beam })" :style="{ height }" />
      </slot>
    </div>

    <div v-if="props.versions?.length || !!slots.default" data-slot="container" :class="b24ui.container({ class: props.b24ui?.container })">
      <slot>
        <B24ChangelogVersion
          v-for="(version, index) in props.versions"
          :key="index"
          :indicator="!!props.indicator"
          v-bind="(version as ChangelogVersionProps)"
        >
          <template v-for="(_, name) in getProxySlots()" #[name]="slotData">
            <slot :name="name" v-bind="(slotData as any)" :version="version" />
          </template>
        </B24ChangelogVersion>
      </slot>
    </div>
  </Primitive>
</template>
