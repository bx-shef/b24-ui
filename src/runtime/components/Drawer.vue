<script lang="ts">
import type { VNode, InjectionKey, ComputedRef } from 'vue'
import type { DrawerRootProps, DrawerRootEmits, DrawerOpenChangeDetails, DrawerContentProps, DrawerContentEmits } from 'reka-ui'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/drawer'
import type { ButtonProps } from './Button.vue'
import type { IconProp } from '../types/icons'
import type { LinkPropsKeys } from './Link.vue'
import type { EmitsToProps } from '../types/utils'
import type { ComponentConfig } from '../types/tv'

type Drawer = ComponentConfig<typeof theme, AppConfig, 'drawer'>

/** How many open drawers a nested drawer adds to the stack, and the size of the frontmost one. */
interface DrawerStackEntry {
  depth: number
  width: number
  height: number
}
const drawerStackInjectionKey: InjectionKey<Set<ComputedRef<DrawerStackEntry>>> = Symbol('bitrix24-ui.drawer-stack')

export interface DrawerProps extends Pick<DrawerRootProps, 'modal' | 'open' | 'defaultOpen' | 'snapPoints' | 'snapPoint' | 'defaultSnapPoint' | 'snapToSequentialPoints'> {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  title?: string
  description?: string
  /**
   * The side of the screen the drawer slides in from and is swiped back to.
   * @defaultValue 'bottom'
   */
  side?: 'top' | 'right' | 'bottom' | 'left' | 'start' | 'end'
  /**
   * Whether to inset the drawer from the edges.
   * @defaultValue true
   */
  inset?: boolean
  /** The content of the drawer. */
  content?: Omit<DrawerContentProps, 'as' | 'asChild' | 'forceMount'> & Partial<EmitsToProps<DrawerContentEmits>>
  /**
   * Render an overlay behind the drawer.
   * @defaultValue true
   */
  overlay?: boolean
  /**
   * Render a handle on the drawer.
   * @defaultValue false
   */
  handle?: boolean
  /** Restrict swipe gestures to the handle when using the built-in container. */
  handleOnly?: boolean
  /**
   * Render the drawer in a portal.
   * @defaultValue true
   */
  portal?: boolean | string | HTMLElement
  /**
   * Display a close button to dismiss the drawer.
   * `{ size: 'xs', color: 'air-tertiary-no-accent' }`{lang="ts-type"}
   * @defaultValue false
   */
  close?: boolean | Omit<ButtonProps, LinkPropsKeys>
  /**
   * The icon displayed in the close button.
   * @defaultValue icons.close
   * @IconComponent
   */
  closeIcon?: IconProp
  /**
   * When `false`, the drawer will not close when clicking outside, pressing escape, or swiping.
   * @defaultValue true
   */
  dismissible?: boolean
  /** Blur the backdrop, respecting reduced motion by default. */
  overlayBlur?: Drawer['variants']['overlayBlur']
  /** @defaultValue true */
  scrollbarThin?: boolean
  class?: any
  b24ui?: Drawer['slots']
}

export interface DrawerEmits extends DrawerRootEmits {
  'close:prevent': []
  'after:enter': []
  'after:leave': []
}

export interface DrawerSlots {
  default?(props?: {}): VNode[]
  content?(props?: {}): VNode[]
  header?(props?: {}): VNode[]
  title?(props?: {}): VNode[]
  description?(props?: {}): VNode[]
  actions?(props?: {}): VNode[]
  close?(props: { b24ui: Drawer['b24ui'] }): VNode[]
  body?(props?: {}): VNode[]
  footer?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, provide, ref, shallowReactive, toRef, useTemplateRef, watch } from 'vue'
import { DrawerRoot, DrawerTrigger, DrawerPortal, DrawerOverlay, DrawerContent, DrawerTitle, DrawerDescription, DrawerHandle, DrawerClose, VisuallyHidden } from 'reka-ui'
import { useForwardProps } from '../composables/useForwardProps'
import { useResizeObserver } from '@vueuse/core'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import OverlayScope from '../utils/OverlayScope'
import { useBlurOnOpen } from '../composables/useBlurOnOpen'
import { useThemeIcons } from '../composables/useThemeIcons'
import { useLocale } from '../composables/useLocale'
import { usePortal } from '../composables/usePortal'
import { pointerDownOutside } from '../utils/overlay'
import { resolveSide, useSideDirection } from '../utils/sides'
import { tv } from '../utils/tv'
import B24Button from './Button.vue'

const _props = withDefaults(defineProps<DrawerProps>(), {
  open: undefined,
  side: 'bottom',
  inset: true,
  portal: true,
  overlay: true,
  modal: true,
  dismissible: true,
  scrollbarThin: true,
  overlayBlur: 'auto'
})
const emits = defineEmits<DrawerEmits>()
const slots = defineSlots<DrawerSlots>()

const props = useComponentProps('drawer', _props, theme)

const { t } = useLocale()
const dir = useSideDirection()
const physicalSide = computed(() => resolveSide(props.side, dir.value))
const appConfig = useThemeConfig() as Drawer['AppConfig']
const componentTheme = useComponentTheme(() => theme)
const icons = useThemeIcons()

const SWIPE_DIRECTION = { top: 'up', bottom: 'down', left: 'left', right: 'right' } as const
const swipeDirection = computed(() => SWIPE_DIRECTION[physicalSide.value])

// reka-ui's `--nested-drawers` only counts one level and clears once the nested drawer
// has left, so the stack is counted here and flips as soon as a nested drawer closes.
const uncontrolledOpen = ref(props.defaultOpen ?? false)
const isOpen = computed(() => props.open ?? uncontrolledOpen.value)
// Only accepted changes move focus (reka-ui#1280). Canceled requests leave the trigger intact.
useBlurOnOpen(isOpen, emits, () => props.content?.finalFocus == null || props.content.finalFocus === true)
// A swipe closes without a DOM event, so `dismissible` is checked on the close reason.
const ALLOWED_CLOSE_REASONS = new Set(['close-press', 'trigger-press'])
function onOpenChange(value: boolean, details: DrawerOpenChangeDetails) {
  if (!value && !props.dismissible && !ALLOWED_CLOSE_REASONS.has(details.reason ?? '')) {
    details.cancel()
    emits('close:prevent')
    return
  }

  // eslint-disable-next-line vue/require-explicit-emits -- inherited from DrawerRootEmits
  emits('update:open', value, details)
  if (!details.isCanceled) {
    uncontrolledOpen.value = value
  }
}

const nestedStack = shallowReactive(new Set<ComputedRef<DrawerStackEntry>>())
provide(drawerStackInjectionKey, nestedStack)
const frontmost = computed(() => [...nestedStack].reduce<DrawerStackEntry>((deepest, entry) => entry.value.depth > deepest.depth ? entry.value : deepest, { depth: 0, width: 0, height: 0 }))
const stack = computed(() => frontmost.value.depth)

// A stacked top or bottom drawer collapses to the frontmost height, so its own height is
// only measured while nothing is open above it.
const contentRef = useTemplateRef<InstanceType<typeof DrawerContent>>('contentRef')
const size = ref({ width: 0, height: 0 })
// `$el` isn't reactive and is a comment node while closed, so `isOpen` re-runs the target.
useResizeObserver(() => isOpen.value && contentRef.value?.$el?.nodeType === 1 ? contentRef.value.$el : undefined, ([entry]) => {
  const el = entry?.target as HTMLElement | undefined
  if (!el) {
    return
  }
  size.value = { width: el.offsetWidth, height: stack.value > 0 ? size.value.height : el.offsetHeight }
}, { box: 'border-box' })
// The observer doesn't fire if the drawer comes back to the same size it was stacked at.
watch(stack, (value) => {
  const el = contentRef.value?.$el
  if (value === 0 && el?.nodeType === 1) {
    size.value = { width: el.offsetWidth, height: el.offsetHeight }
  }
}, { flush: 'post' })

const parentStack = inject(drawerStackInjectionKey, undefined)
const stackEntry = computed<DrawerStackEntry>(() => {
  if (!isOpen.value) {
    return { depth: 0, width: 0, height: 0 }
  }
  return { ...(stack.value > 0 ? frontmost.value : size.value), depth: stack.value + 1 }
})
parentStack?.add(stackEntry)
onBeforeUnmount(() => parentStack?.delete(stackEntry))

const stackStyle = computed(() => stack.value > 0
  ? { '--snap-offset': '0px', '--drawer-stack': stack.value, '--drawer-own-width': `${size.value.width}px`, '--drawer-stack-width': `${frontmost.value.width}px`, '--drawer-stack-height': `${frontmost.value.height}px` }
  : undefined)

// Reka 2 measures snap points vertically, including for side drawers.
const vertical = computed(() => physicalSide.value === 'top' || physicalSide.value === 'bottom')
const baseProps = useForwardProps(props, ['open', 'defaultOpen', 'modal'])
const snapProps = useForwardProps(props, ['snapPoints', 'snapPoint', 'defaultSnapPoint', 'snapToSequentialPoints'])
const rootProps = computed(() => vertical.value ? { ...baseProps.value, ...snapProps.value } : baseProps.value)

function onSnapPointChange(value: NonNullable<DrawerRootProps['snapPoint']> | null) {
  // eslint-disable-next-line vue/require-explicit-emits -- declared via `DrawerEmits extends DrawerRootEmits`, which the rule doesn't resolve through
  emits('update:snapPoint', value)
}

// Reka waits for all popup animations and cancels interrupted transitions.
function onOpenComplete(value: boolean) {
  // eslint-disable-next-line vue/require-explicit-emits -- declared via `DrawerEmits extends DrawerRootEmits`, which the rule doesn't resolve through
  emits('update:openComplete', value)
  if (value) {
    emits('after:enter')
  } else {
    emits('after:leave')
  }
}

const portalProps = usePortal(toRef(() => props.portal))
const contentProps = toRef(() => props.content)
const contentEvents = { pointerDownOutside }

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.drawer)({
  side: physicalSide.value,
  inset: props.inset,
  snapPoints: stack.value === 0 && vertical.value && !!props.snapPoints?.length,
  overlay: props.overlay,
  overlayBlur: props.overlayBlur,
  scrollbarThin: props.scrollbarThin
}))
</script>

<template>
  <DrawerRoot
    v-bind="rootProps"
    :swipe-direction="swipeDirection"
    @update:open="onOpenChange"
    @update:open-complete="onOpenComplete"
    @update:snap-point="onSnapPointChange"
  >
    <DrawerTrigger v-if="!!slots.default" as-child :class="props.class">
      <slot />
    </DrawerTrigger>

    <DrawerPortal v-bind="portalProps">
      <OverlayScope v-slot="{ backdropStyle }" :backdrop="props.modal && props.overlay">
        <DrawerOverlay v-if="props.overlay" force-render data-slot="overlay" :style="backdropStyle" :class="b24ui.overlay({ class: props.b24ui?.overlay })" />

        <DrawerContent
          ref="contentRef"
          :dir="props.side === 'start' || props.side === 'end' ? dir : undefined"
          data-slot="content"
          :data-stacked="stack > 0 ? '' : undefined"
          :style="stackStyle"
          :class="b24ui.content({ class: [!slots.default && props.class, props.b24ui?.content] })"
          v-bind="contentProps"
          v-on="contentEvents"
        >
          <DrawerHandle
            v-if="props.handle || props.handleOnly"
            data-slot="handle"
            :class="b24ui.handle({ class: props.b24ui?.handle })"
          />

          <VisuallyHidden v-if="(!props.title && !slots.title) || (!props.description && !slots.description) || !!slots.content">
            <DrawerTitle v-if="!props.title && !slots.title" />
            <DrawerTitle v-else-if="!!slots.content">
              <slot name="title">
                {{ props.title }}
              </slot>
            </DrawerTitle>

            <DrawerDescription v-if="!props.description && !slots.description" />
            <DrawerDescription v-else-if="!!slots.content">
              <slot name="description">
                {{ props.description }}
              </slot>
            </DrawerDescription>
          </VisuallyHidden>

          <slot name="content">
            <div data-slot="container" :data-reka-swipe-ignore="props.handleOnly ? '' : undefined" :class="b24ui.container({ class: props.b24ui?.container })">
              <div v-if="!!slots.header || (props.title || !!slots.title) || (props.description || !!slots.description) || (props.close || !!slots.close) || !!slots.actions" data-slot="header" :class="b24ui.header({ class: props.b24ui?.header })">
                <slot name="header">
                  <div v-if="props.title || !!slots.title || props.description || !!slots.description" data-slot="wrapper" :class="b24ui.wrapper({ class: props.b24ui?.wrapper })">
                    <DrawerTitle v-if="!props.title && !slots.title" />
                    <DrawerTitle v-else data-slot="title" :class="b24ui.title({ class: props.b24ui?.title })">
                      <slot name="title">
                        {{ props.title }}
                      </slot>
                    </DrawerTitle>

                    <DrawerDescription v-if="!props.description && !slots.description" />
                    <DrawerDescription v-else data-slot="description" :class="b24ui.description({ class: props.b24ui?.description })">
                      <slot name="description">
                        {{ props.description }}
                      </slot>
                    </DrawerDescription>
                  </div>

                  <div v-if="!!slots.actions || props.close || !!slots.close" data-slot="actions" :class="b24ui.actions({ class: props.b24ui?.actions })">
                    <slot name="actions" />

                    <DrawerClose v-if="props.close || !!slots.close" as-child>
                      <slot name="close" :b24ui="b24ui">
                        <B24Button
                          v-if="props.close"
                          :icon="props.closeIcon || icons.close"
                          size="xs"
                          color="air-tertiary-no-accent"
                          :aria-label="t('drawer.close')"
                          v-bind="(typeof props.close === 'object' ? props.close : {})"
                          data-slot="close"
                          :class="b24ui.close({ class: props.b24ui?.close })"
                        />
                      </slot>
                    </DrawerClose>
                  </div>
                </slot>
              </div>

              <div v-if="!!slots.body" data-slot="body" :class="b24ui.body({ class: props.b24ui?.body })">
                <slot name="body" />
              </div>

              <div v-if="!!slots.footer" data-slot="footer" :class="b24ui.footer({ class: props.b24ui?.footer })">
                <slot name="footer" />
              </div>
            </div>
          </slot>
        </DrawerContent>
      </OverlayScope>
    </DrawerPortal>
  </DrawerRoot>
</template>
