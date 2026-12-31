<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/page-card'
import type { IconProp } from '../types/icons'
import type { AvatarProps } from './Avatar.vue'
import type { LinkProps } from './Link.vue'
import type { ComponentConfig } from '../types/tv'

type PageCard = ComponentConfig<typeof theme, AppConfig, 'pageCard'>

export interface PageCardProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any | { root?: any, title?: any }
  /**
   * The icon displayed above the title. Takes precedence over `avatar` — when both
   * are set, only the plain icon is rendered.
   * @IconComponent
   */
  icon?: IconProp
  /**
   * Render a `B24Avatar` in the leading position. Ignored when `icon` is set.
   * Avatar size falls back to the theme's `leadingAvatarSize` slot.
   */
  avatar?: AvatarProps
  title?: string
  description?: string
  /**
   * The orientation of the page card.
   * @defaultValue 'vertical'
   */
  orientation?: PageCard['variants']['orientation']
  /**
   * Reverse the order of the default slot.
   * @defaultValue false
   */
  reverse?: boolean
  /**
   * Display a line around the page card.
   */
  highlight?: boolean
  /**
   * @defaultValue 'air-primary'
   */
  highlightColor?: PageCard['variants']['highlightColor']
  /**
   * Display a spotlight effect that follows your mouse cursor and highlights borders on hover.
   */
  spotlight?: boolean
  /**
   * @defaultValue 'air-primary'
   */
  spotlightColor?: PageCard['variants']['spotlightColor']
  /**
   * @defaultValue 'outline'
   */
  variant?: PageCard['variants']['variant']
  to?: LinkProps['to']
  target?: LinkProps['target']
  onClick?: (event: MouseEvent) => void
  class?: any
  b24ui?: PageCard['slots']
}

export interface PageCardSlots {
  header?(props?: {}): VNode[]
  body?(props?: {}): VNode[]
  leading?(props: { b24ui: PageCard['b24ui'] }): VNode[]
  title?(props?: {}): VNode[]
  description?(props?: {}): VNode[]
  footer?(props?: {}): VNode[]
  default?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed, effectScope, ref, shallowRef, watch, onMounted, onBeforeUnmount } from 'vue'
import { Primitive } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps, useComponentTheme } from '../composables/useComponentProps'
import { usePrefix } from '../composables/usePrefix'
import { useSpotlight } from '../composables/useSpotlight'
import { getSlotChildrenText, resolveAs } from '../utils'
import { tv } from '../utils/tv'
import { requestIdleCallback, cancelIdleCallback } from '../utils/prefetch'
import B24Avatar from './Avatar.vue'
import B24Link from './Link.vue'

defineOptions({ inheritAttrs: false })

const _props = withDefaults(defineProps<PageCardProps>(), {
  orientation: 'vertical'
})
const slots = defineSlots<PageCardSlots>()

const props = useComponentProps('pageCard', _props, theme)

const cardRef = ref<HTMLElement>()

const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as PageCard['AppConfig']

const idle = ref(false)
let idleId: ReturnType<typeof requestIdleCallback>

onMounted(() => {
  idleId = requestIdleCallback(() => {
    idle.value = true
  })
})

onBeforeUnmount(() => {
  cancelIdleCallback(idleId)
})

const mouse = shallowRef<ReturnType<typeof useSpotlight>>()

watch(() => props.spotlight && idle.value, (enabled, _, onCleanup) => {
  if (!enabled) {
    return
  }
  const scope = effectScope(true)
  mouse.value = scope.run(() => useSpotlight(() => {
    // Read `as` to establish reactive dependency: the root element changes with it
    void as.value.root
    return cardRef.value
  }))
  onCleanup(() => {
    scope.stop()
    mouse.value = undefined
  })
})

const elementX = computed(() => mouse.value?.elementX.value ?? 0)
const elementY = computed(() => mouse.value?.elementY.value ?? 0)
const prefix = usePrefix()

// eslint-disable-next-line vue/no-dupe-keys
const spotlight = computed(() => props.spotlight && (elementX.value !== 0 || elementY.value !== 0))

// eslint-disable-next-line vue/no-dupe-keys
const as = computed(() => resolveAs(props.as, { root: 'div', title: 'div' }))

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.pageCard)({
  orientation: props.orientation,
  reverse: props.reverse,
  variant: props.variant,
  to: !!props.to || !!props.onClick,
  title: !!props.title || !!slots.title,
  highlight: props.highlight,
  highlightColor: props.highlightColor,
  spotlight: spotlight.value,
  spotlightColor: props.spotlightColor
}))

const ariaLabel = computed(() => {
  const slotText = slots.title && getSlotChildrenText(slots.title())
  return (slotText || props.title || 'Card link').trim()
})
</script>

<template>
  <Primitive
    ref="cardRef"
    :as="as.root"
    :data-orientation="props.orientation"
    data-slot="root"
    :class="b24ui.root({ class: [props.b24ui?.root, props.class] })"
    v-bind="!props.to ? $attrs : {}"
    :style="spotlight && { '--spotlight-x': `${elementX}px`, '--spotlight-y': `${elementY}px` }"
    @click="props.onClick"
  >
    <div v-if="props.spotlight" data-slot="spotlight" :class="b24ui.spotlight({ class: props.b24ui?.spotlight })" />

    <div data-slot="container" :class="b24ui.container({ class: props.b24ui?.container })">
      <div v-if="!!slots.header || (props.icon || props.avatar || !!slots.leading) || !!slots.body || (props.title || !!slots.title) || (props.description || !!slots.description) || !!slots.footer" data-slot="wrapper" :class="b24ui.wrapper({ class: props.b24ui?.wrapper })">
        <div v-if="!!slots.header" data-slot="header" :class="b24ui.header({ class: props.b24ui?.header })">
          <slot name="header" />
        </div>

        <div v-if="props.icon || props.avatar || !!slots.leading" data-slot="leading" :class="b24ui.leading({ class: props.b24ui?.leading })">
          <slot name="leading" :b24ui="b24ui">
            <Component
              :is="props.icon"
              v-if="props.icon"
              data-slot="leadingIcon"
              :class="b24ui.leadingIcon({ class: props.b24ui?.leadingIcon })"
            />
            <B24Avatar
              v-else-if="!!props.avatar"
              :size="((props.b24ui?.leadingAvatarSize || b24ui.leadingAvatarSize()) as AvatarProps['size'])"
              v-bind="props.avatar"
              data-slot="leadingAvatar"
              :class="b24ui.leadingAvatar({ class: props.b24ui?.leadingAvatar })"
            />
          </slot>
        </div>

        <div v-if="!!slots.body || (props.title || !!slots.title) || (props.description || !!slots.description)" data-slot="body" :class="b24ui.body({ class: props.b24ui?.body })">
          <slot name="body">
            <Primitive v-if="props.title || !!slots.title" :as="as.title" data-slot="title" :class="b24ui.title({ class: props.b24ui?.title })">
              <slot name="title">
                {{ props.title }}
              </slot>
            </Primitive>

            <div v-if="props.description || !!slots.description" data-slot="description" :class="b24ui.description({ class: props.b24ui?.description })">
              <slot name="description">
                {{ props.description }}
              </slot>
            </div>
          </slot>
        </div>

        <div v-if="!!slots.footer" data-slot="footer" :class="b24ui.footer({ class: props.b24ui?.footer })">
          <slot name="footer" />
        </div>
      </div>

      <slot />
    </div>

    <B24Link
      v-if="props.to"
      :aria-label="ariaLabel"
      v-bind="{ to: props.to, target: props.target, ...$attrs }"
      :class="prefix('focus:outline-none peer')"
      raw
    >
      <span :class="prefix('absolute inset-0')" aria-hidden="true" />
    </B24Link>
  </Primitive>
</template>
