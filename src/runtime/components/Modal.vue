<script lang="ts">
import type { DialogRootProps, DialogRootEmits, DialogContentProps, DialogContentEmits, PointerDownOutsideEvent } from 'reka-ui'
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/modal'
import type { IconProp } from '../types/icons'
import type { ButtonProps } from './Button.vue'
import type { LinkPropsKeys } from './Link.vue'
import type { EmitsToProps } from '../types/utils'
import type { ComponentConfig } from '../types/tv'

type Modal = ComponentConfig<typeof theme, AppConfig, 'modal'>

interface DecisionAction {
  /** Only cancel dismisses the dialog. */
  key: 'confirm' | 'alternative' | 'cancel'
  variant?: 'primary' | 'outline' | 'plain'
  label: string
  disabled?: boolean
}

interface ModalDecision {
  /** Center the heading and reserve space for optional artwork and a note. */
  layout?: 'illustrated'
  /** One to three distinct actions in display and keyboard order. */
  actions: readonly DecisionAction[]
  subtitle?: string
  warning?: boolean
  /** While pending, disable all actions and prevent dismissal. */
  loading?: 'confirm' | 'alternative' | false
  error?: string
}

export interface ModalProps extends DialogRootProps {
  title?: string
  description?: string
  /** Use a label for compact confirmation or ordered actions for a decision. Close on success. */
  confirm?: ModalDecision | {
    label: string
    cancel?: string
    subtitle?: string
    /** Tint the surface without changing the primary action. */
    warning?: boolean
    disabled?: boolean
    /** Block submission and dismissal while the operation is pending. */
    loading?: boolean
  }
  /** The content of the modal. */
  content?: Omit<DialogContentProps, 'as' | 'asChild' | 'forceMount'> & Partial<EmitsToProps<DialogContentEmits>>
  /**
   * Render an overlay behind the modal.
   * @defaultValue true
   */
  overlay?: boolean
  /**
   * Render an overlay blur behind the modal.
   * `auto` use `motion-safe`.
   * @defaultValue 'auto'
   */
  overlayBlur?: Modal['variants']['overlayBlur']
  /**
   * When `true`, enables scrollable overlay mode where content scrolls within the overlay.
   * @defaultValue false
   */
  scrollable?: boolean
  /**
   * Animate the modal when opening or closing.
   * @defaultValue true
   */
  transition?: boolean
  /**
   * When `true`, the modal will take up the full screen.
   * @defaultValue false
   */
  fullscreen?: boolean
  /**
   * Below 768 CSS px of available width (the viewport, or the frame in a Bitrix24 slider) the
   * modal is shown as a bottom sheet (not with `fullscreen`). The same element is restyled, so form state, focus and
   * nested dialogs survive a width change. Set `false` for a documented exception.
   * @defaultValue true
   */
  sheet?: boolean
  /**
   * Render the modal in a portal.
   * @defaultValue true
   */
  portal?: boolean | string | HTMLElement
  /**
   * Display a close button to dismiss the modal.
   * `{ size: 'xs', color: 'air-tertiary-no-accent' }`{lang="ts-type"}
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
   * When `false`, the modal will not close when clicking outside or pressing escape.
   * @defaultValue false
   */
  dismissible?: boolean
  /**
   * @defaultValue true
   */
  scrollbarThin?: boolean
  class?: any
  b24ui?: Modal['slots']
}

export interface ModalEmits extends DialogRootEmits {
  'confirm': []
  'alternative': []
  'leave': []
  'after:leave': []
  'enter': []
  'after:enter': []
  'close:prevent': []
}

export interface ModalSlots {
  default?(props: { open: boolean }): VNode[]
  content?(props: { close: () => void }): VNode[]
  header?(props: { close: () => void }): VNode[]
  title?(props?: {}): VNode[]
  description?(props?: {}): VNode[]
  actions?(props?: {}): VNode[]
  close?(props: { b24ui: Modal['b24ui'] }): VNode[]
  body?(props: { close: () => void }): VNode[]
  /** Contextual warning, rendered after the introduction in a confirmation. */
  risk?(): VNode[]
  /** Decorative artwork for an illustrated decision. */
  illustration?(): VNode[]
  /** Secondary information before the actions. */
  finePrint?(): VNode[]
  footer?(props: { close: () => void }): VNode[]
}
</script>

<script setup lang="ts">
import { computed, onBeforeUpdate, ref, toRef, watch } from 'vue'
import { DialogRoot, DialogTrigger, DialogPortal, DialogOverlay, DialogContent, DialogTitle, DialogDescription, DialogClose, VisuallyHidden } from 'reka-ui'
import { createReusableTemplate } from '@vueuse/core'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { useForwardProps } from '../composables/useForwardProps'
import { useBlurOnOpen } from '../composables/useBlurOnOpen'
import OverlayScope from '../utils/OverlayScope'
import { useLocale } from '../composables/useLocale'
import { usePortal } from '../composables/usePortal'
import { pointerDownOutside } from '../utils/overlay'
import { tv } from '../utils/tv'
import { useThemeIcons } from '../composables/useThemeIcons'
import B24Button from './Button.vue'

const icons = useThemeIcons()

const _props = withDefaults(defineProps<ModalProps>(), {
  close: true,
  portal: true,
  overlay: true,
  transition: true,
  modal: true,
  dismissible: true,
  scrollbarThin: true,
  overlayBlur: 'auto',
  sheet: true
})
const emits = defineEmits<ModalEmits>()
const slots = defineSlots<ModalSlots>()

const props = useComponentProps('modal', _props, theme)

const { t } = useLocale()
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as Modal['AppConfig']

// `useBlurOnOpen` wraps the emits as a workaround for reka-ui#1280; drop it and
// restore the bare `emits` argument when that is fixed upstream. See #159.
const emitRoot = useBlurOnOpen(() => props.open, emits)
const rootProps = useForwardProps(props, ['modal', 'unmountOnHide'])
const portalProps = usePortal(toRef(() => props.portal))
const contentProps = toRef(() => props.content)
// Slot presence is not reactive in production. Refresh it when a conditional slot changes.
const customFooter = ref(!!slots.footer)
const customContent = ref(!!slots.content)
const hasRisk = ref(!!slots.risk)
onBeforeUpdate(() => {
  customFooter.value = !!slots.footer
  customContent.value = !!slots.content
  hasRisk.value = !!slots.risk
})
const confirmation = computed(() => customContent.value || customFooter.value ? undefined : props.confirm)

const decision = computed(() => confirmation.value && 'actions' in confirmation.value ? confirmation.value : undefined)
const illustrated = computed(() => decision.value?.layout === 'illustrated')
const actionColors = {
  primary: 'air-primary',
  outline: 'air-secondary-no-accent',
  plain: 'air-tertiary-no-accent'
} as const

const actions = computed(() => {
  const value = confirmation.value
  if (!value) return []
  const items: readonly DecisionAction[] = 'actions' in value
    ? value.actions
    : [
        { key: 'confirm', label: value.label, disabled: value.disabled },
        ...(value.cancel ? [{ key: 'cancel' as const, label: value.cancel }] : [])
      ]
  // Don't promote a different operation when a malformed list contains duplicate keys.
  const keys = new Set(items.map(item => item.key))
  if (keys.size !== items.length || items.length > 3) return []
  const highlighted = items.some(item => item.variant === 'primary')
  return items.map((item, index) => ({
    ...item,
    disabled: 'actions' in value ? item.disabled || !!value.loading : item.key === 'cancel' ? value.loading : item.disabled,
    loading: 'actions' in value ? value.loading === item.key : item.key === 'confirm' ? value.loading : undefined,
    variant: item.variant ?? (index === 0 && !highlighted ? 'primary' : index === 2 ? 'plain' : 'outline')
  } as const))
})

// Reka decides whether a dialog is controlled at mount. Keep that choice stable
// and guard all close paths, including ModalDialogClose inside a custom body.
const localOpen = ref(props.defaultOpen ?? false)

function updateOpen(open: boolean) {
  if (!open && confirmation.value?.loading) {
    emits('close:prevent')
    return
  }
  if (props.open === undefined) localOpen.value = open
  emitRoot('update:open', open)
}

function choose(action: DecisionAction, close: () => void) {
  if (!confirmation.value || confirmation.value.loading || action.disabled) return
  if (action.key === 'cancel') close()
  else if (action.key === 'alternative') emits('alternative')
  else if (action.key === 'confirm') emits('confirm')
}

// Disabling the focused button would otherwise move keyboard focus to the page.
let confirmationDialog: HTMLElement | undefined
const decisionError = ref<HTMLElement>()
watch(() => decision.value?.error, (error) => {
  // Preserve the reading position when the user has tabbed to a link during loading.
  if (!error || !illustrated.value || !confirmationDialog) return
  if (confirmationDialog.ownerDocument.activeElement !== confirmationDialog) return
  decisionError.value?.focus({ preventScroll: true })
}, { flush: 'post' })
watch(() => confirmation.value?.loading, (pending) => {
  if (pending && confirmationDialog?.contains(confirmationDialog.ownerDocument.activeElement)) {
    confirmationDialog.focus({ preventScroll: true })
  }
})

// Reka wraps Tab with preventScroll. Reveal the newly focused control in a long decision.
function revealAction(event: FocusEvent) {
  const target = event.target
  if (!decision.value || !(target instanceof HTMLElement) || target === event.currentTarget) return
  target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
}

function focusConfirmation(event: Event) {
  const dialog = event.target
  if (!(dialog instanceof HTMLElement)) return
  confirmationDialog = dialog
  if (!confirmation.value || event.defaultPrevented) return
  event.preventDefault()
  // The illustrated footer can be visible while the conditions are clipped.
  const panel = illustrated.value && dialog.querySelector<HTMLElement>('[data-slot="contentWrapper"]')
  if (panel && panel.scrollHeight > panel.clientHeight + 1) {
    panel.focus({ preventScroll: true })
    return
  }
  const cancel = dialog.querySelector<HTMLElement>('[data-slot="cancel"]:not(:disabled)')
  // Keep the introduction visible and keyboard-scrollable when the actions start below the fold.
  const bounds = cancel?.getBoundingClientRect()
  const viewport = dialog.ownerDocument.documentElement.clientHeight
  const target = cancel && bounds && bounds.top >= 0 && bounds.bottom <= Math.min(dialog.getBoundingClientRect().bottom, viewport) ? cancel : dialog
  target.focus({ preventScroll: true })
}

const contentEvents = computed(() => {
  if (!props.dismissible || confirmation.value?.loading) {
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
    pointerDownOutside: (e: PointerDownOutsideEvent) => pointerDownOutside(e, { scrollable: props.scrollable })
  }
})

const [DefineContentTemplate, ReuseContentTemplate] = createReusableTemplate()

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.modal)({
  transition: props.transition,
  fullscreen: props.fullscreen,
  overlayBlur: props.overlay ? props.overlayBlur : 'off',
  overlay: props.overlay,
  scrollable: props.scrollable,
  sheet: props.sheet,
  compact: !!confirmation.value,
  decision: !!decision.value,
  illustrated: illustrated.value,
  expanded: !illustrated.value && !!confirmation.value && (hasRisk.value || actions.value.length > 2),
  warning: !!confirmation.value?.warning,
  useFooter: customFooter.value || !!confirmation.value
}))
</script>

<!-- eslint-disable vue/no-template-shadow -->
<template>
  <DialogRoot v-slot="{ open, close }" v-bind="rootProps" :open="props.open ?? localOpen" @update:open="updateOpen">
    <DefineContentTemplate>
      <DialogContent
        data-slot="content"
        :class="b24ui.content({ class: [!slots.default && props.class, props.b24ui?.content] })"
        v-bind="contentProps"
        @focusin="revealAction"
        @open-auto-focus="focusConfirmation"
        @close-auto-focus="confirmationDialog = undefined"
        @enter="!props.scrollable && emits('enter')"
        @after-enter="!props.scrollable && emits('after:enter')"
        @leave="!props.scrollable && emits('leave')"
        @after-leave="!props.scrollable && emits('after:leave')"
        v-on="contentEvents"
      >
        <VisuallyHidden v-if="(!props.title && !slots.title) || (!confirmation && !props.description && !slots.description) || !!slots.content">
          <DialogTitle v-if="!props.title && !slots.title" />
          <DialogTitle v-else-if="!!slots.content">
            <slot name="title">
              {{ props.title }}
            </slot>
          </DialogTitle>

          <DialogDescription v-if="!confirmation && !props.description && !slots.description" />
          <DialogDescription v-else-if="!!slots.content">
            <slot name="description">
              {{ props.description }}
            </slot>
          </DialogDescription>
        </VisuallyHidden>

        <slot name="content" :close="close">
          <div
            v-if="!!slots.header || (props.title || !!slots.title) || (props.description || !!slots.description) || (props.close || !!slots.close) || !!slots.body || !!slots.actions || !!confirmation"
            data-slot="contentWrapper"
            :tabindex="illustrated ? -1 : undefined"
            :class="b24ui.contentWrapper({ class: props.b24ui?.contentWrapper, scrollbarThin: illustrated && !props.scrollable && Boolean(props.scrollbarThin) })"
          >
            <div
              v-if="!!slots.header || (props.title || !!slots.title) || (props.description || !!slots.description) || (props.close || !!slots.close) || !!slots.actions || (illustrated && !!slots.illustration)"
              data-slot="header"
              :data-close-only="!slots.header && !slots.actions && !props.title && !slots.title && !props.description && !slots.description && !illustrated ? '' : undefined"
              :class="b24ui.header({ class: props.b24ui?.header })"
            >
              <slot name="header" :close="close">
                <div
                  v-if="props.title || !!slots.title || props.description || !!slots.description || (illustrated && !!slots.illustration)"
                  data-slot="wrapper"
                  :class="b24ui.wrapper({ class: props.b24ui?.wrapper })"
                >
                  <div v-if="illustrated && slots.illustration" inert aria-hidden="true" data-slot="illustration" :class="b24ui.illustration({ class: props.b24ui?.illustration })">
                    <slot name="illustration" />
                  </div>
                  <DialogTitle v-if="!illustrated && !props.title && !slots.title" />
                  <DialogTitle v-else-if="props.title || slots.title" data-slot="title" :class="b24ui.title({ class: props.b24ui?.title })">
                    <slot name="title">
                      {{ props.title }}
                    </slot>
                  </DialogTitle>

                  <template v-if="confirmation">
                    <p v-if="confirmation.subtitle" data-slot="subtitle" :class="b24ui.description({ class: props.b24ui?.description })">
                      {{ confirmation.subtitle }}
                    </p>
                  </template>
                  <DialogDescription v-else-if="!props.description && !slots.description" />
                  <DialogDescription v-else data-slot="description" :class="b24ui.description({ class: props.b24ui?.description })">
                    <slot name="description">
                      {{ props.description }}
                    </slot>
                  </DialogDescription>
                </div>

                <div v-if="illustrated && slots.actions" data-slot="actions" :class="b24ui.actions({ class: props.b24ui?.actions })">
                  <slot name="actions" />
                </div>
                <div
                  v-if="(!illustrated && !!slots.actions) || props.close || !!slots.close"
                  :data-slot="illustrated ? 'closeWrapper' : 'actions'"
                  :class="illustrated ? b24ui.closeWrapper({ class: props.b24ui?.closeWrapper }) : b24ui.actions({ class: props.b24ui?.actions })"
                >
                  <slot v-if="!illustrated" name="actions" />

                  <B24Button
                    v-if="confirmation?.loading && (props.close || slots.close)"
                    disabled
                    size="xs"
                    :icon="props.closeIcon || icons.close"
                    color="air-tertiary-no-accent"
                    :aria-label="t('modal.close')"
                    data-slot="close"
                    :class="b24ui.close({ class: props.b24ui?.close })"
                  />
                  <DialogClose v-else-if="props.close || !!slots.close" as-child>
                    <slot name="close" :b24ui="b24ui">
                      <B24Button
                        v-if="props.close"
                        :icon="props.closeIcon || icons.close"
                        size="xs"
                        color="air-tertiary-no-accent"
                        :aria-label="t('modal.close')"
                        v-bind="(typeof props.close === 'object' ? props.close : {})"
                        data-slot="close"
                        :class="b24ui.close({ class: props.b24ui?.close })"
                      />
                    </slot>
                  </DialogClose>
                </div>
              </slot>
            </div>

            <div v-if="confirmation" data-slot="body" :class="b24ui.body({ class: props.b24ui?.body })">
              <DialogDescription as="div" data-slot="description">
                <slot v-if="props.description || slots.description" name="description">{{ props.description }}</slot>
                <slot v-else name="body" :close="close" />
              </DialogDescription>
              <slot v-if="props.description || slots.description" name="body" :close="close" />
              <div v-if="slots.risk" data-slot="risk" :class="b24ui.risk({ class: props.b24ui?.risk })">
                <slot name="risk" />
              </div>
              <div v-if="illustrated && slots.finePrint" data-slot="finePrint" :class="b24ui.finePrint({ class: props.b24ui?.finePrint })">
                <slot name="finePrint" />
              </div>
              <p
                v-if="decision?.error"
                ref="decisionError"
                role="alert"
                :tabindex="illustrated ? -1 : undefined"
                data-slot="error"
                :class="b24ui.error({ class: props.b24ui?.error })"
              >
                {{ decision.error }}
              </p>
            </div>
            <div v-else-if="!!slots.body" data-slot="body" :class="b24ui.body({ class: props.b24ui?.body, scrollbarThin: Boolean(props.scrollbarThin) })">
              <slot name="body" :close="close" />
            </div>
          </div>

          <div v-if="confirmation" data-slot="footer" :class="b24ui.footer({ class: props.b24ui?.footer })">
            <B24Button
              v-for="action in actions"
              :key="action.key"
              :data-slot="action.key"
              type="button"
              :size="decision ? 'xl' : undefined"
              :color="actionColors[action.variant]"
              :label="action.label"
              :disabled="action.disabled"
              :loading="action.loading"
              :class="action.variant === 'primary' ? b24ui.confirm({ class: props.b24ui?.confirm }) : b24ui.cancel({ class: props.b24ui?.cancel })"
              @click="choose(action, close)"
            />
          </div>
          <div v-else-if="!!slots.footer" data-slot="footer" :class="b24ui.footer({ class: props.b24ui?.footer })">
            <slot name="footer" :close="close" />
          </div>
        </slot>
      </DialogContent>
    </DefineContentTemplate>

    <DialogTrigger v-if="!!slots.default" as-child :class="props.class">
      <slot :open="open" />
    </DialogTrigger>

    <DialogPortal v-bind="portalProps" :force-mount="(portalProps.disabled && props.unmountOnHide === false) || undefined">
      <OverlayScope v-slot="{ backdropStyle }" :backdrop="open && props.modal && props.overlay">
        <template v-if="props.scrollable">
          <DialogOverlay
            data-slot="overlay"
            :style="backdropStyle"
            :class="b24ui.overlay({ class: props.b24ui?.overlay })"
            @enter="emits('enter')"
            @after-enter="emits('after:enter')"
            @leave="emits('leave')"
            @after-leave="emits('after:leave')"
          >
            <ReuseContentTemplate />
          </DialogOverlay>
        </template>

        <template v-else>
          <DialogOverlay v-if="props.overlay" data-slot="overlay" :style="backdropStyle" :class="b24ui.overlay({ class: props.b24ui?.overlay })" />

          <ReuseContentTemplate />
        </template>
      </OverlayScope>
    </DialogPortal>
  </DialogRoot>
</template>
