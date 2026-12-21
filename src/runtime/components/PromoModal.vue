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
  subtitle?: string
  description?: string
  /** Options for the desktop Modal. Override shared settings only in this mode. */
  modal?: Pick<ModalProps, 'overlay' | 'overlayBlur' | 'dismissible' | 'scrollbarThin' | 'closeIcon' | 'transition' | 'scrollable'>
  /** Options for the bottom Drawer. Override shared settings only in this mode. */
  drawer?: Pick<DrawerProps, 'overlay' | 'overlayBlur' | 'dismissible' | 'scrollbarThin' | 'closeIcon' | 'handle' | 'handleOnly' | 'closeThreshold'>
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
  'after:leave': []
}

export interface PromoModalSlots {
  default?(props: { open: boolean }): VNode[]
  content?(props: { close: () => void, title: string, subtitle?: string, description?: string }): VNode[]
  actions?(props: { close: () => void }): VNode[]
  character?(props?: {}): VNode[]
  body?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId, useTemplateRef, watch } from 'vue'
import { Primitive } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useComponentProps } from '../composables/useComponentProps'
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
  portal: true,
  dismissible: true
})
const emits = defineEmits<PromoModalEmits>()
const slots = defineSlots<PromoModalSlots>()
const props = useComponentProps('promoModal', _props)
const appConfig = useAppConfig() as PromoModal['AppConfig']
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
    // Vaul echoes the initial open value when the drawer mounts.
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

// Vaul can report a cancelled close long after reopening. The body leaves
// the DOM only when the active dialog has actually finished closing.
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
    description: props.description,
    class: props.class,
    dismissible: options?.dismissible ?? props.dismissible,
    overlayBlur: options?.overlayBlur ?? props.overlayBlur,
    ...pick(options ?? {}, ['overlay', 'scrollbarThin', 'closeIcon']),
    ...(isDrawer.value
      ? pick(props.drawer ?? {}, ['handle', 'handleOnly', 'closeThreshold'])
      : { transition: props.modal?.transition, scrollable: scrollable.value, unmountOnHide: true })
  }
}))

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv({ extend: theme, ...(appConfig.b24ui?.promoModal || {}) })({
  mobile: isDrawer.value || mobile.value
}))
</script>

<template>
  <component
    :is="Wrapper"
    :open="mounted && open"
    close
    v-bind="panelProps"
    :b24ui="{
      content: b24ui.content({ class: props.b24ui?.content }),
      container: b24ui.container({ class: props.b24ui?.container }),
      header: b24ui.header({ class: props.b24ui?.header }),
      wrapper: b24ui.headerWrapper({ class: props.b24ui?.headerWrapper }),
      close: b24ui.close({ class: props.b24ui?.close }),
      body: b24ui.panelBody({ class: props.b24ui?.panelBody })
    }"
    @update:open="open = $event"
    @close:prevent="emits('close:prevent')"
  >
    <template v-if="slots.default" #default>
      <Primitive ref="trigger" as-child>
        <slot :open="open" />
      </Primitive>
    </template>

    <template #body>
      <div data-slot="root" :class="b24ui.root({ class: props.b24ui?.root })" @vue:unmounted="afterLeave">
        <div aria-hidden="true" data-slot="character" :class="b24ui.character({ class: props.b24ui?.character })">
          <slot name="character">
            <div data-slot="cornflowerWrapper" :class="b24ui.cornflowerWrapper({ class: props.b24ui?.cornflowerWrapper })">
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
                    <stop offset="0" stop-color="#6E5BFF" />
                    <stop offset=".5" stop-color="#3FA9FF" />
                    <stop offset="1" stop-color="#7CFFE4" />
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
            <h2 aria-hidden="true" data-slot="title" :class="b24ui.title({ class: props.b24ui?.title })">
              {{ props.title }}
            </h2>
            <p v-if="props.subtitle" data-slot="subtitle" :class="b24ui.subtitle({ class: props.b24ui?.subtitle })">
              {{ props.subtitle }}
            </p>
            <div v-if="props.description || slots.body" data-slot="body" :class="b24ui.body({ class: props.b24ui?.body })">
              <slot name="body">
                <p aria-hidden="true">{{ props.description }}</p>
              </slot>
            </div>
            <div v-if="slots.actions || props.actions?.length" data-slot="actions" :class="b24ui.actions({ class: props.b24ui?.actions })">
              <slot name="actions" :close="close">
                <B24Button
                  v-for="({ key, closeOnClick, ...action }, index) in props.actions"
                  :key="key === undefined ? index : `${typeof key}:${key}`"
                  v-bind="action"
                  @click="closeOnClick !== false && !$event.defaultPrevented && close()"
                />
              </slot>
            </div>
          </slot>
        </div>
      </div>
    </template>
  </component>
</template>
