<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/promo-modal'
import type { ComponentConfig } from '../types/tv'
import type { ButtonProps } from './Button.vue'
import type { DrawerProps } from './Drawer.vue'
import type { ModalProps } from './Modal.vue'

type PromoModal = ComponentConfig<typeof theme, AppConfig, 'promoModal'>

export interface PromoModalProps extends Pick<ModalProps, 'open' | 'defaultOpen' | 'portal' | 'dismissible' | 'overlayBlur'> {
  /** Accessible dialog name, also used by the default heading. */
  title: string
  /** Compact, centered error result with a static illustration. @defaultValue 'promo' */
  variant?: 'promo' | 'error'
  /** Maximum width of the desktop panel. @defaultValue 'md' */
  size?: 'sm' | 'md' | 'lg'
  /** Layout when characterPosition is omitted. @defaultValue 'horizontal' */
  orientation?: 'horizontal' | 'vertical'
  /** Overrides orientation on desktop. Sheets always place the artwork above the text. */
  characterPosition?: 'start' | 'end' | 'top'
  /** Show the decorative area, including the character slot. @defaultValue true */
  character?: boolean
  /** Animate the default flower when motion is allowed. @defaultValue true */
  animation?: boolean
  subtitle?: string
  description?: string
  /** Options for the desktop Modal. Override shared settings only in this mode. */
  modal?: Pick<ModalProps, 'overlay' | 'overlayBlur' | 'dismissible' | 'scrollbarThin' | 'closeIcon' | 'transition' | 'scrollable'>
  /** Options for the bottom Drawer. Override shared settings only in this mode. */
  drawer?: Pick<DrawerProps, 'overlay' | 'overlayBlur' | 'dismissible' | 'scrollbarThin' | 'closeIcon' | 'handle' | 'handleOnly'>
  /** Buttons displayed below the message. */
  actions?: (ButtonProps & {
    /** Stable identity when actions are reordered. */
    key?: string | number
    /** Close the dialog on click unless the event is prevented. Defaults to true. */
    closeOnClick?: boolean
  })[]
  class?: any
  b24ui?: PromoModal['slots']
}

export interface PromoModalEmits {
  'update:open': [open: boolean]
  'close:prevent': []
  'after:enter': []
  'after:leave': []
}

export interface PromoModalSlots {
  default?(props: { open: boolean }): VNode[]
  content?(props: { close: () => void, title: string, subtitle?: string, description?: string }): VNode[]
  actions?(props: { close: () => void }): VNode[]
  title?(props: { title: string }): VNode[]
  subtitle?(props: { subtitle?: string }): VNode[]
  character?(props?: {}): VNode[]
  body?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId, useTemplateRef, watch } from 'vue'
import { useResizeObserver } from '@vueuse/core'
import { Primitive } from 'reka-ui'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { useForwardProps } from '../composables/useForwardProps'
import { pick } from '../utils'
import { tv } from '../utils/tv'
import { useDevice } from '../composables/useDevice'
import { petals } from '../assets/cornflower'
import B24Drawer from './Drawer.vue'
import B24Modal from './Modal.vue'
import B24Button from './Button.vue'

const _props = withDefaults(defineProps<PromoModalProps>(), {
  open: undefined,
  variant: 'promo',
  size: 'md',
  orientation: 'horizontal',
  character: true,
  animation: true,
  portal: true,
  dismissible: true
})
const emits = defineEmits<PromoModalEmits>()
const slots = defineSlots<PromoModalSlots>()
const props = useComponentProps('promoModal', _props, theme)
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as PromoModal['AppConfig']
const { screen, isBitrixMobile } = useDevice()
const gradientId = useId()
const mobile = computed(() => isBitrixMobile.value || screen.value.isMobile)
// Start with the same trigger during SSR and hydration. Keep the active dialog
// mounted across resizes so focus and state inside custom slots survive.
const mounted = ref(false)
const isDrawer = ref(isBitrixMobile.value)
const Wrapper = computed(() => isDrawer.value ? B24Drawer : B24Modal)
const internalOpen = ref(props.defaultOpen ?? false)
const open = computed({
  get: () => props.open ?? internalOpen.value,
  set(value: boolean) {
    if (value === (props.open ?? internalOpen.value)) return
    internalOpen.value = value
    emits('update:open', value)
  }
})

onMounted(() => {
  isDrawer.value = mobile.value
  mounted.value = true
})

const trigger = useTemplateRef('trigger')
function updateWrapper() {
  if (isDrawer.value === mobile.value) return
  const focused = trigger.value?.$el === document.activeElement
  isDrawer.value = mobile.value
  if (focused) nextTick(() => trigger.value?.$el?.focus({ preventScroll: true }))
}

// Modal changes the DOM parent of its content in scrollable mode. Keep
// that choice for the whole opening so inputs retain their value and focus.
const scrollable = ref(props.modal?.scrollable)

// Wait for the body to leave the DOM before changing the underlying panel.
// An interrupted close must preserve the current panel.
let leaving = false
watch(open, (value) => {
  if (value && !leaving) scrollable.value = props.modal?.scrollable
  leaving = !value
})
watch(mobile, () => {
  if (mounted.value && !open.value && !leaving) updateWrapper()
}, { flush: 'post' })

function afterLeave() {
  if (open.value || !leaving) return
  leaving = false
  emits('after:leave')
  updateWrapper()
}

function close() {
  open.value = false
}

// Only forward presentation and interaction settings. PromoModal owns open,
// the accessible name, the close button and the lifetime of the active panel.
const panelProps = useForwardProps(computed(() => {
  const options = isDrawer.value ? props.drawer : props.modal

  return {
    portal: props.portal,
    title: props.title,
    class: props.class,
    dismissible: options?.dismissible ?? props.dismissible,
    overlayBlur: options?.overlayBlur ?? props.overlayBlur,
    ...pick(options ?? {}, ['overlay', 'scrollbarThin', 'closeIcon']),
    ...(isDrawer.value
      ? {
          side: 'bottom' as const,
          inset: false,
          handle: props.drawer?.handleOnly || (props.drawer?.handle ?? true),
          handleOnly: props.drawer?.handleOnly
        }
      : { transition: props.modal?.transition, scrollable: scrollable.value, unmountOnHide: true })
  }
}))

// Reka reports when the drawer settles. For Modal, watch the panel or its
// scrollable parent, excluding animations inside the content.
function afterPanelEnter() {
  if (isDrawer.value && open.value) emits('after:enter')
}

const root = useTemplateRef('root')
watch([open, root], async ([visible, element], _, onCleanup) => {
  if (isDrawer.value || !visible || !element) return
  let cancelled = false
  onCleanup(() => {
    cancelled = true
  })
  const panel = element.closest('[role="dialog"]')
  const target = scrollable.value ? panel?.parentElement : panel
  const animations = target?.getAnimations?.().filter(animation => animation.effect?.getTiming().iterations !== Infinity)
  await Promise.allSettled(animations?.map(animation => animation.finished) ?? [])
  if (!cancelled && open.value) emits('after:enter')
}, { flush: 'post' })

const body = useTemplateRef('body')
const message = useTemplateRef('message')
const overflowing = ref(false)
useResizeObserver([body, message], () => {
  overflowing.value = !!body.value && body.value.scrollHeight > body.value.clientHeight + 1
})

const stacked = computed(() => isDrawer.value || mobile.value)
const position = computed(() => stacked.value || props.variant === 'error' ? 'top' : props.characterPosition ?? (props.orientation === 'vertical' ? 'top' : 'end'))

// Slot presence can change without a reactive prop change.
function hasFooter() {
  return !slots.content && !!(slots.actions || props.actions?.length)
}

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.promoModal)({
  variant: props.variant,
  mobile: stacked.value,
  scrollable: isDrawer.value ? undefined : !!scrollable.value,
  size: props.size,
  characterPosition: position.value,
  character: props.character,
  animation: props.animation,
  overflowing: overflowing.value,
  scrollbarThin: (isDrawer.value ? props.drawer : props.modal)?.scrollbarThin ?? true
}))
</script>

<template>
  <component
    :is="Wrapper"
    :open="mounted && open"
    close
    v-bind="panelProps"
    :description="slots.body || slots.content ? undefined : props.description"
    :b24ui="{
      overlay: b24ui.overlay({ class: props.b24ui?.overlay }),
      handle: b24ui.handle({ class: props.b24ui?.handle }),
      footer: b24ui.footer({ class: props.b24ui?.footer }),
      contentWrapper: b24ui.contentWrapper({ useFooter: hasFooter(), class: props.b24ui?.contentWrapper }),
      content: b24ui.content({ class: props.b24ui?.content }),
      container: b24ui.container({ class: props.b24ui?.container }),
      header: b24ui.header({ class: props.b24ui?.header }),
      wrapper: b24ui.headerWrapper({ class: props.b24ui?.headerWrapper }),
      close: b24ui.close({ class: props.b24ui?.close }),
      body: b24ui.panelBody({ useFooter: hasFooter(), class: props.b24ui?.panelBody })
    }"
    @update:open="open = $event"
    @close:prevent="emits('close:prevent')"
    @after:enter="afterPanelEnter"
  >
    <template v-if="slots.default" #default>
      <Primitive ref="trigger" as-child>
        <slot :open="open" />
      </Primitive>
    </template>

    <template #body>
      <div ref="root" data-slot="root" :class="b24ui.root({ class: props.b24ui?.root })" @vue:unmounted="afterLeave">
        <div v-if="props.character" inert aria-hidden="true" data-slot="character" :class="b24ui.character({ class: props.b24ui?.character })">
          <slot name="character">
            <svg
              v-if="props.variant === 'error'"
              data-slot="errorIllustration"
              class="block h-auto w-full"
              viewBox="0 0 144 128"
              aria-hidden="true"
              focusable="false"
            >
              <circle cx="72" cy="64" r="57" fill="currentColor" opacity=".08" />
              <circle cx="124" cy="30" r="5" fill="currentColor" opacity=".4" />
              <circle cx="17" cy="90" r="3" fill="currentColor" opacity=".55" />
              <g fill="none" stroke="currentColor" stroke-linecap="round">
                <path d="M48 59 36 71a19 19 0 0 0 27 27l12-12" stroke-width="11" />
                <path d="m69 42 12-12a19 19 0 0 1 27 27L96 69" stroke-width="11" opacity=".68" />
                <path d="m52 75 11-11m18 0 11-11" stroke-width="10" />
                <path d="m42 34 9 9m-2-22 9 3M30 44l9 3m54 38 9 9m-16 10 9 3m10-26 9 3" stroke-width="4" />
              </g>
            </svg>
            <div v-else data-slot="cornflowerWrapper" :class="b24ui.cornflowerWrapper({ class: props.b24ui?.cornflowerWrapper })">
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                width="240"
                height="216"
                data-slot="cornflower"
                :class="b24ui.cornflower({ class: props.b24ui?.cornflower })"
              >
                <defs>
                  <linearGradient
                    :id="gradientId"
                    gradientUnits="userSpaceOnUse"
                    x1="1.55"
                    y1="1.3"
                    x2="22.45"
                    y2="21.7"
                  >
                    <stop offset="0" stop-color="var(--b24ui-promo-start, #6E5BFF)" />
                    <stop offset=".5" stop-color="var(--b24ui-promo-middle, #3FA9FF)" />
                    <stop offset="1" stop-color="var(--b24ui-promo-end, #7CFFE4)" />
                  </linearGradient>
                </defs>
                <path
                  v-for="(petal, index) in petals"
                  :key="index"
                  :d="petal"
                  :fill="`url(#${gradientId})`"
                  :style="{ animationDelay: `${index * 110}ms` }"
                  :class="b24ui.petal({ class: props.b24ui?.petal })"
                />
              </svg>
            </div>
          </slot>
        </div>
        <div data-slot="wrapper" :class="b24ui.wrapper({ class: props.b24ui?.wrapper })">
          <slot name="content" :close="close" :title="props.title" :subtitle="props.subtitle" :description="props.description">
            <h2 inert aria-hidden="true" data-slot="title" :class="b24ui.title({ class: props.b24ui?.title })">
              <slot name="title" :title="props.title">{{ props.title }}</slot>
            </h2>
            <p v-if="props.subtitle || slots.subtitle" data-slot="subtitle" :class="b24ui.subtitle({ class: props.b24ui?.subtitle })">
              <slot name="subtitle" :subtitle="props.subtitle">{{ props.subtitle }}</slot>
            </p>
            <div v-if="props.description || slots.body" ref="body" data-slot="body" :data-reka-swipe-ignore="isDrawer ? '' : undefined" :class="b24ui.body({ class: props.b24ui?.body })">
              <div ref="message" data-slot="message">
                <slot name="body">
                  <p aria-hidden="true">{{ props.description }}</p>
                </slot>
              </div>
            </div>
          </slot>
        </div>
      </div>
    </template>

    <template v-if="hasFooter()" #footer>
      <div data-slot="actions" :data-reka-swipe-ignore="isDrawer ? '' : undefined" :class="b24ui.actions({ class: props.b24ui?.actions })">
        <slot name="actions" :close="close">
          <B24Button
            v-for="({ key, closeOnClick, ...action }, index) in props.actions"
            :key="key === undefined ? index : `${typeof key}:${key}`"
            v-bind="action"
            @click="closeOnClick !== false && !$event.defaultPrevented && close()"
          />
        </slot>
      </div>
    </template>
  </component>
</template>
