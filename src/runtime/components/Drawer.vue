<script lang="ts">
import type { VNode } from 'vue'
import type { DrawerRootProps, DrawerRootEmits } from 'vaul-vue'
import type { DialogContentProps, DialogContentEmits } from 'reka-ui'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/drawer'
import type { ButtonProps } from './Button.vue'
import type { IconProp } from '../types/icons'
import type { LinkPropsKeys } from './Link.vue'
import type { EmitsToProps } from '../types/utils'
import type { ComponentConfig } from '../types/tv'

type Drawer = ComponentConfig<typeof theme, AppConfig, 'drawer'>

export interface DrawerProps extends Pick<DrawerRootProps, 'activeSnapPoint' | 'closeThreshold' | 'shouldScaleBackground' | 'setBackgroundColorOnScale' | 'scrollLockTimeout' | 'fixed' | 'dismissible' | 'modal' | 'open' | 'defaultOpen' | 'nested' | 'direction' | 'noBodyStyles' | 'handleOnly' | 'preventScrollRestoration' | 'snapPoints'> {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  title?: string
  description?: string
  /**
   * Whether to inset the drawer from the edges.
   * @defaultValue false
   */
  inset?: boolean
  /** The content of the drawer. */
  content?: Omit<DialogContentProps, 'as' | 'asChild' | 'forceMount'> & Partial<EmitsToProps<DialogContentEmits>>
  /**
   * Render an overlay behind the drawer.
   * @defaultValue true
   */
  overlay?: boolean
  /**
   * Render an overlay blur behind the modal.
   * `auto` use `motion-safe`.
   * @defaultValue 'auto'
   */
  overlayBlur?: Drawer['variants']['overlayBlur']
  /**
   * Render a handle on the drawer.
   * @defaultValue true
   */
  handle?: boolean
  /**
   * Render the drawer in a portal.
   * @defaultValue true
   */
  portal?: boolean | string | HTMLElement
  /**
   * Whether the drawer is nested in another drawer.
   * @defaultValue false
   */
  nested?: boolean
  /**
   * @defaultValue true
   */
  scrollbarThin?: boolean
  /**
   * Display a close button to dismiss the drawer.
   * `{ size: 'md', color: 'air-tertiary-no-accent' }`{lang="ts-type"}
   * @defaultValue false
   */
  close?: boolean | Omit<ButtonProps, LinkPropsKeys>
  /**
   * The icon displayed in the close button.
   * @defaultValue icons.close
   * @IconComponent
   */
  closeIcon?: IconProp
  class?: any
  b24ui?: Drawer['slots']
}

export interface DrawerEmits extends DrawerRootEmits {
  (e: 'after:leave' | 'after:enter' | 'close:prevent'): void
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
import { computed, ref, toRef } from 'vue'
import { VisuallyHidden } from 'reka-ui'
import { DrawerRoot, DrawerRootNested, DrawerTrigger, DrawerPortal, DrawerOverlay, DrawerContent, DrawerTitle, DrawerDescription, DrawerHandle, DrawerClose } from 'vaul-vue'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { useForwardProps } from '../composables/useForwardProps'
import { useBlurOnOpen } from '../composables/useBlurOnOpen'
import { useLocale } from '../composables/useLocale'
import OverlayScope from '../utils/OverlayScope'
import { usePortal } from '../composables/usePortal'
import { pointerDownOutside } from '../utils/overlay'
import { tv } from '../utils/tv'
import { useThemeIcons } from '../composables/useThemeIcons'
import B24Button from './Button.vue'

const icons = useThemeIcons()

const _props = withDefaults(defineProps<DrawerProps>(), {
  direction: 'bottom',
  portal: true,
  overlay: true,
  handle: true,
  modal: true,
  dismissible: true,
  scrollbarThin: true,
  overlayBlur: 'auto'
})
const emits = defineEmits<DrawerEmits>()
const slots = defineSlots<DrawerSlots>()

const props = useComponentProps('drawer', _props, theme)

const { t } = useLocale()

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as Drawer['AppConfig']

// `useBlurOnOpen` wraps the emits as a workaround for reka-ui#1280; drop it and
// restore the bare `emits` argument when that is fixed upstream. See #159.
const rootProps = useForwardProps(props, ['activeSnapPoint', 'closeThreshold', 'shouldScaleBackground', 'setBackgroundColorOnScale', 'scrollLockTimeout', 'fixed', 'dismissible', 'modal', 'open', 'defaultOpen', 'nested', 'direction', 'noBodyStyles', 'handleOnly', 'preventScrollRestoration', 'snapPoints'], useBlurOnOpen(() => props.open, emits))
// Vaul fades its backdrop in at the last snap point. It emits the active point
// for handle and drag changes even when the consumer leaves it uncontrolled.
const internalSnapPoint = ref<DrawerProps['activeSnapPoint']>()
const backdrop = computed(() => {
  const active = props.activeSnapPoint === undefined ? internalSnapPoint.value : props.activeSnapPoint
  return props.modal && props.overlay && (!props.snapPoints?.length || active === props.snapPoints.at(-1))
})
const portalProps = usePortal(toRef(() => props.portal))
// reka-ui sets `pointer-events: none` on `<body>` for modal dialogs, so `noBodyStyles` must opt out of it too
const contentProps = toRef(() => props.noBodyStyles ? { disableOutsidePointerEvents: false, ...props.content } : props.content)
const contentRef = ref<{ $el?: HTMLElement } | null>(null)

// vaul-vue cancels reka-ui's `openAutoFocus`, so nothing moves focus into the drawer
// and the focus trap has no "last focused" element to pull back to: focus stayed on
// `<body>` and Tab walked the page under the drawer (#296). Do what `Modal` gets
// from reka-ui: focus the first tabbable element, else the content itself.
const TABBABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
function focusContent() {
  // `modal=false` drawers are not trapped, so leave focus where the user had it
  if (!props.modal) return
  // a `content.onOpenAutoFocus` handler is bound with the content props and runs first:
  // if it put focus inside the drawer, keep it there
  const el = contentRef.value?.$el
  if (!el || el.contains(document.activeElement)) return
  const target = Array.from(el.querySelectorAll<HTMLElement>(TABBABLE))
    .find(node => !node.closest('[aria-hidden="true"]') && ((node as any).checkVisibility?.() ?? true)) || el
  target.focus({ preventScroll: true })
}

// Without snap points Vaul otherwise closes a non-dismissible drawer on a handle tap.
const preventHandleCycle = computed(() => !props.dismissible && !props.snapPoints?.length)

const contentEvents = computed(() => {
  if (!props.dismissible) {
    const events = ['interactOutside', 'escapeKeyDown']

    return events.reduce((acc, curr) => {
      acc[curr] = (e: Event) => {
        e.preventDefault()
        emits('close:prevent')
      }
      return acc
    }, {} as Record<typeof events[number], (e: Event) => void>)
  }

  return {
    pointerDownOutside
  }
})

// vaul also fires `animationEnd(false)` when a closed drawer mounts, so only a real close emits `after:leave`
let entered = false
function onAnimationEnd(open: boolean) {
  if (open) {
    entered = true
    emits('after:enter')
  } else if (entered) {
    entered = false
    emits('after:leave')
  }
}

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.drawer)({
  direction: props.direction,
  inset: props.inset,
  snapPoints: props.snapPoints && props.snapPoints.length > 0,
  overlayBlur: props.overlayBlur,
  overlay: props.overlay,
  scrollbarThin: props.scrollbarThin
}))
</script>

<template>
  <component :is="props.nested ? DrawerRootNested : DrawerRoot" v-bind="rootProps" @update:active-snap-point="internalSnapPoint = $event" @animation-end="onAnimationEnd">
    <DrawerTrigger v-if="!!slots.default" as-child :class="props.class">
      <slot />
    </DrawerTrigger>

    <DrawerPortal v-bind="portalProps">
      <OverlayScope v-slot="{ backdropStyle }" :backdrop="backdrop">
        <DrawerOverlay v-if="props.overlay" data-slot="overlay" :style="backdropStyle" :class="b24ui.overlay({ class: props.b24ui?.overlay })" />

        <DrawerContent
          ref="contentRef"
          data-slot="content"
          :class="b24ui.content({ class: [!slots.default && props.class, props.b24ui?.content] })"
          v-bind="contentProps"
          v-on="contentEvents"
          @open-auto-focus="focusContent"
        >
          <DrawerHandle
            v-if="props.handle"
            data-slot="handle"
            :prevent-cycle="preventHandleCycle"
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
            <div data-slot="container" :class="b24ui.container({ class: props.b24ui?.container })">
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
                          size="md"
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
  </component>
</template>
