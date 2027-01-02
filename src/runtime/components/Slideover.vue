<script lang="ts">
import type { DialogRootProps, DialogRootEmits, DialogContentProps, DialogContentEmits } from 'reka-ui'
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/slideover'
import type { IconProp } from '../types/icons'
import type { ButtonProps } from './Button.vue'
import type { LinkPropsKeys } from './Link.vue'
import type { EmitsToProps } from '../types/utils'
import type { ComponentConfig } from '../types/tv'

type Slideover = ComponentConfig<typeof theme, AppConfig, 'slideover'>

export interface SlideoverProps extends DialogRootProps {
  title?: string
  description?: string
  /** The content of the slideover. */
  content?: Omit<DialogContentProps, 'as' | 'asChild' | 'forceMount'> & Partial<EmitsToProps<DialogContentEmits>>
  /**
   * Render an overlay behind the slideover.
   * @defaultValue true
   */
  overlay?: boolean
  /**
   * Render an overlay blur behind the slideover.
   * `auto` use `motion-safe`.
   * @defaultValue 'off'
   */
  overlayBlur?: Slideover['variants']['overlayBlur']
  /**
   * Animate the slideover when opening or closing.
   * @defaultValue true
   */
  transition?: boolean
  /**
   * The side of the slideover.
   * @defaultValue 'bottom'
   */
  side?: Slideover['variants']['side'] | 'start' | 'end'
  /**
   * Whether to inset the slideover from the edges.
   * @defaultValue false
   */
  inset?: boolean
  /**
   * Below 768 CSS px of available width (the viewport, or the frame in a Bitrix24 slider) the
   * slideover is shown as a bottom sheet of almost the full height, whatever the `side`. The same element is restyled, so form state, focus and
   * nested dialogs survive a width change. Set `false` to opt out or `narrow` to switch at 480px and below.
   * @defaultValue true
   */
  sheet?: boolean | 'narrow'
  /**
   * Render the slideover in a portal.
   * @defaultValue true
   */
  portal?: boolean | string | HTMLElement
  /**
   * Display a close button to dismiss the slideover.
   * `{ color: 'air-primary', size: 'lg' }`{lang="ts"} for the external button
   * `{ color: 'air-tertiary-no-accent', size: 'xs' }`{lang="ts"} for `top` or `inset`
   * @defaultValue true
   */
  close?: boolean | Omit<ButtonProps, LinkPropsKeys>
  /**
   * The icon displayed in the close button.
   * @defaultValue icons.close
   * @IconComponent
   */
  closeIcon?: IconProp
  /**
   * When `false`, the slideover will not close when clicking outside or pressing escape.
   * @defaultValue false
   */
  dismissible?: boolean
  class?: any
  b24ui?: Slideover['slots']
}

export interface SlideoverEmits extends DialogRootEmits {
  'leave': []
  'after:leave': []
  'enter': []
  'after:enter': []
  'close:prevent': []
}

export interface SlideoverSlots {
  'default'?(props: { open: boolean }): VNode[]
  'content'?(props: { close: () => void }): VNode[]
  'header'?(props: { close: () => void }): VNode[]
  'title'?(props?: {}): VNode[]
  'description'?(props?: {}): VNode[]
  /** Icon buttons next to the external close button. */
  'external-actions'?(props: { close: () => void }): VNode[]
  'actions'?(props?: {}): VNode[]
  'close'?(props: { b24ui: Slideover['b24ui'] }): VNode[]
  'body'?(props: { close: () => void }): VNode[]
  'footer'?(props: { close: () => void }): VNode[]
}
</script>

<script setup lang="ts">
import { computed, toRef, useTemplateRef, watch, shallowRef } from 'vue'
import { DialogRoot, DialogTrigger, DialogPortal, DialogOverlay, DialogContent, DialogTitle, DialogDescription, DialogClose, VisuallyHidden } from 'reka-ui'
import { useResizeObserver } from '@vueuse/core'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { useForwardProps } from '../composables/useForwardProps'
import { useBlurOnOpen } from '../composables/useBlurOnOpen'
import OverlayScope from '../utils/OverlayScope'
import { useLocale } from '../composables/useLocale'
import { usePortal } from '../composables/usePortal'
import { pointerDownOutside } from '../utils/overlay'
import { resolveSide, useSideDirection } from '../utils/sides'
import { tv } from '../utils/tv'
import { useThemeIcons } from '../composables/useThemeIcons'
import B24Button from './Button.vue'

const icons = useThemeIcons()

const _props = withDefaults(defineProps<SlideoverProps>(), {
  close: true,
  portal: true,
  overlay: true,
  transition: true,
  modal: true,
  dismissible: true,
  side: 'bottom',
  overlayBlur: 'off',
  sheet: true
})
const emits = defineEmits<SlideoverEmits>()
const slots = defineSlots<SlideoverSlots>()

const props = useComponentProps('slideover', _props, theme)

const { t } = useLocale()
const dir = useSideDirection()
const physicalSide = computed(() => resolveSide(props.side, dir.value))
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as Slideover['AppConfig']

// `useBlurOnOpen` wraps the emits as a workaround for reka-ui#1280; drop it and
// restore the bare `emits` argument when that is fixed upstream. See #159.
const rootProps = useForwardProps(props, ['open', 'defaultOpen', 'modal', 'unmountOnHide'], useBlurOnOpen(() => props.open, emits))
const portalProps = usePortal(toRef(() => props.portal))
const contentProps = toRef(() => props.content)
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

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.slideover)({
  transition: props.transition,
  side: physicalSide.value,
  inset: props.inset,
  overlayBlur: props.overlayBlur,
  useFooter: !!slots.footer,
  sheet: props.sheet === true,
  narrowSheet: props.sheet === 'narrow'
}))

const isBtnCloseExternal = computed(() => !props.inset && physicalSide.value !== 'top')

// A browser may leave a partially visible tab stop clipped. Scroll only the
// action group, both on Tab and when its orientation changes under focus.
const actions = useTemplateRef<HTMLElement>('externalActions')
function revealAction() {
  const group = actions.value
  const active = group?.ownerDocument.activeElement
  if (!group || !active || !group.contains(active)) return

  const bounds = group.getBoundingClientRect()
  const item = active.getBoundingClientRect()
  group.scrollLeft += Math.min(0, item.left - bounds.left) + Math.max(0, item.right - bounds.right)
  group.scrollTop += Math.min(0, item.top - bounds.top) + Math.max(0, item.bottom - bounds.bottom)
}
useResizeObserver(actions, revealAction)

// Mobile keyboards can resize only the visual viewport. Listen while mounted,
// leaving pinch zoom and browsers without VisualViewport to CSS.
const panel = useTemplateRef('panel')
const viewportStyle = shallowRef<Record<string, string>>()
watch(panel, (element, _, onCleanup) => {
  const viewport = element && window.visualViewport
  if (!viewport) return

  const update = () => {
    viewportStyle.value = viewport.scale === 1
      ? { '--slideover-height': `${viewport.height}px`, '--slideover-offset': `${viewport.offsetTop}px` }
      : undefined
  }

  update()
  viewport.addEventListener('resize', update)
  viewport.addEventListener('scroll', update)
  onCleanup(() => {
    viewportStyle.value = undefined
    viewport.removeEventListener('resize', update)
    viewport.removeEventListener('scroll', update)
  })
})
</script>

<!-- eslint-disable vue/no-template-shadow -->
<template>
  <DialogRoot v-slot="{ open, close }" v-bind="rootProps">
    <DialogTrigger v-if="!!slots.default" as-child :class="props.class">
      <slot :open="open" />
    </DialogTrigger>

    <DialogPortal v-bind="portalProps" :force-mount="(portalProps.disabled && props.unmountOnHide === false) || undefined">
      <OverlayScope v-slot="{ backdropStyle }" :backdrop="open && props.modal && props.overlay">
        <DialogOverlay v-if="props.overlay" data-slot="overlay" :style="backdropStyle" :class="b24ui.overlay({ class: props.b24ui?.overlay })" />

        <DialogContent
          ref="panel"
          :style="viewportStyle"
          :data-side="physicalSide"
          :dir="props.side === 'start' || props.side === 'end' ? dir : undefined"
          data-slot="content"
          :class="b24ui.content({ class: [!slots.default && props.class, props.b24ui?.content] })"
          v-bind="contentProps"
          @enter="emits('enter')"
          @after-enter="emits('after:enter')"
          @leave="emits('leave')"
          @after-leave="emits('after:leave')"
          v-on="contentEvents"
        >
          <VisuallyHidden v-if="(!props.title && !slots.title) || (!props.description && !slots.description) || !!slots.content">
            <DialogTitle v-if="!props.title && !slots.title" />
            <DialogTitle v-else-if="!!slots.content">
              <slot name="title">
                {{ props.title }}
              </slot>
            </DialogTitle>

            <DialogDescription v-if="!props.description && !slots.description" />
            <DialogDescription v-else-if="!!slots.content">
              <slot name="description">
                {{ props.description }}
              </slot>
            </DialogDescription>
          </VisuallyHidden>

          <div
            v-if="(isBtnCloseExternal && (props.close || !!slots.close)) || !!slots['external-actions']"
            ref="externalActions"
            data-slot="externalActions"
            :class="b24ui.externalActions({ class: props.b24ui?.externalActions })"
            @focusin="revealAction"
          >
            <DialogClose
              v-if="isBtnCloseExternal && (props.close || !!slots.close)"
              as-child
              :class="slots.close ? b24ui.customClose({ class: props.b24ui?.customClose }) : undefined"
            >
              <slot name="close" :b24ui="b24ui">
                <B24Button
                  v-if="props.close"
                  :icon="props.closeIcon || icons.close"
                  class="group"
                  :title="t('slideover.close')"
                  color="air-primary"
                  :aria-label="t('slideover.close')"
                  size="lg"
                  :b24ui="{
                    baseLine: 'ps-1 pe-1',
                    label: b24ui.closeLabel({ class: props.b24ui?.closeLabel })
                  }"
                  v-bind="(typeof props.close === 'object' ? props.close : {})"
                  data-slot="close"
                  :class="b24ui.close({ class: props.b24ui?.close })"
                />
              </slot>
            </DialogClose>
            <slot name="external-actions" :close="close" />
          </div>

          <slot name="content" :close="close">
            <div
              v-if="!!slots.header || (props.title || !!slots.title) || (props.description || !!slots.description) || (!isBtnCloseExternal && (props.close || !!slots.close)) || !!slots.actions"
              data-slot="header"
              :data-close-only="!slots.header && !slots.actions && !props.title && !slots.title && !props.description && !slots.description ? '' : undefined"
              :class="b24ui.header({ class: props.b24ui?.header })"
            >
              <slot name="header" :close="close">
                <div
                  v-if="props.title || !!slots.title || props.description || !!slots.description"
                  data-slot="wrapper"
                  :class="b24ui.wrapper({ class: props.b24ui?.wrapper })"
                >
                  <DialogTitle v-if="!props.title && !slots.title" />
                  <DialogTitle v-else data-slot="title" :class="b24ui.title({ class: props.b24ui?.title })">
                    <slot name="title">
                      {{ props.title }}
                    </slot>
                  </DialogTitle>

                  <DialogDescription v-if="!props.description && !slots.description" />
                  <DialogDescription v-else data-slot="description" :class="b24ui.description({ class: props.b24ui?.description })">
                    <slot name="description">
                      {{ props.description }}
                    </slot>
                  </DialogDescription>
                </div>

                <div v-if="!!slots.actions || (!isBtnCloseExternal && (props.close || !!slots.close))" data-slot="actions" :class="b24ui.actions({ class: props.b24ui?.actions })">
                  <slot name="actions" />

                  <template v-if="!isBtnCloseExternal && (props.close || !!slots.close)">
                    <DialogClose v-if="props.close || !!slots.close" as-child>
                      <slot name="close" :b24ui="b24ui">
                        <B24Button
                          v-if="props.close"
                          :icon="props.closeIcon || icons.close"
                          class="group"
                          color="air-tertiary-no-accent"
                          :aria-label="t('slideover.close')"
                          size="xs"
                          v-bind="(typeof props.close === 'object' ? props.close : {})"
                          data-slot="close"
                          :class="b24ui.close({ class: props.b24ui?.close })"
                        />
                      </slot>
                    </DialogClose>
                  </template>
                </div>
              </slot>
            </div>

            <template v-if="!!slots['body']">
              <div data-slot="body" :class="b24ui.body({ class: props.b24ui?.body })">
                <slot name="body" :close="close" />
              </div>
            </template>

            <div v-if="!!slots.footer" data-slot="footer" :class="b24ui.footer({ class: props.b24ui?.footer })">
              <slot name="footer" :close="close" />
            </div>
          </slot>
        </DialogContent>
      </OverlayScope>
    </DialogPortal>
  </DialogRoot>
</template>
