<script lang="ts">
import type { Ref, VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/button'
import type { UseComponentIconsProps } from '../composables/useComponentIcons'
import type { AvatarProps } from './Avatar.vue'
import type { LinkProps } from './Link.vue'
import type { ComponentConfig } from '../types/tv'

type Button = ComponentConfig<typeof theme, AppConfig, 'button'>

export interface ButtonProps extends UseComponentIconsProps, Omit<LinkProps, 'raw' | 'custom' | 'isAction'> {
  /** Display `icon` on the leading side even when `trailing` is set. */
  leading?: boolean
  /**
   * Display a separate icon before the label.
   * @IconComponent
   */
  leadingIcon?: UseComponentIconsProps['icon']
  label?: string
  /**
   * @defaultValue 'air-secondary-no-accent'
   */
  color?: Button['variants']['color']
  activeColor?: Button['variants']['color']
  /**
   * @deprecated Renders nothing on the `air-*` colours, the default among
   *   them: the `depth` compound variants are keyed on the legacy colour
   *   names only.
   *
   * @removed 3.0.0
   * @defaultValue 'normal'
   */
  depth?: Button['variants']['depth']
  /**
   * @deprecated Same as `depth` — no effect on the `air-*` colours.
   *
   * @removed 3.0.0
   */
  activeDepth?: Button['variants']['depth']
  /**
   * @defaultValue 'md'
   */
  size?: Button['variants']['size']
  /**
   * Rounds the corners of the button
   * @defaultValue false
   */
  rounded?: boolean
  /**
   * Render the button full width
   * @defaultValue false
   */
  block?: boolean
  /**
   * Set loading state automatically based on the `@click` promise state
   * @defaultValue false
   */
  loadingAuto?: boolean
  /**
   * Disable uppercase label
   * @defaultValue true
   */
  normalCase?: boolean
  /**
   * Shows LoaderWaitIcon in loading mode
   * @defaultValue false
   */
  useWait?: boolean
  /**
   * Shows LoaderClockIcon icon in loading mode
   * @defaultValue false
   */
  useClock?: boolean
  /**
   * Shows a dropdown chevron on the right side, from the dictionary's
   * `chevronDown` role, so an `app.config` override reaches it.
   * @defaultValue false
   */
  useDropdown?: boolean
  onClick?: ((event: MouseEvent) => void) | Array<((event: MouseEvent) => void)>
  class?: any
  /**
   * The class to apply when the link is active
   * @defaultValue ''
   */
  activeClass?: string
  /**
   * The class to apply when the link is inactive
   * @defaultValue ''
   */
  inactiveClass?: string
  b24ui?: Button['slots']
}

export interface ButtonSlots {
  leading?(props: { b24ui: Button['b24ui'] }): VNode[]
  default?(props: { b24ui: Button['b24ui'] }): VNode[]
  trailing?(props: { b24ui: Button['b24ui'] }): VNode[]
}
</script>

<script setup lang="ts">
import { computed, ref, inject } from 'vue'
import { defu } from 'defu'
import { useAppConfig } from '#imports'
import { useComponentProps } from '../composables/useComponentProps'
import { useComponentIcons } from '../composables/useComponentIcons'
import { useFieldGroup } from '../composables/useFieldGroup'
import { formLoadingInjectionKey } from '../composables/useFormField'
import { mergeClasses } from '../utils'
import { tv } from '../utils/tv'
import { linkKeys, LinkSlot } from '../utils/link'
import icons from '../dictionary/components'
import B24Avatar from './Avatar.vue'
import B24Link from './Link.vue'
import B24LinkBase from './LinkBase.vue'
import B24Icon from './Icon.vue'
// The three loading glyphs are picked by `useWait` / `useClock` / neither, so
// they are a set of three rather than one overridable role. Recorded as a
// deliberate exception in `.sync/PORTING.md` §2; do not route them through
// the dictionary's `loading` role, which would collapse the choice to one.
import { builtInIcons } from '../dictionary/built-in-icons'

const _props = withDefaults(defineProps<ButtonProps>(), {
  type: 'button',
  normalCase: true
})
const slots = defineSlots<ButtonSlots>()

const props = useComponentProps('button', _props)

const appConfig = useAppConfig() as Button['AppConfig']
const { orientation, size: buttonSize, noSplit } = useFieldGroup<ButtonProps>(_props)

// Without `to` or `href`, `LinkSlot` stands in for the Link and these are never read
const isLink = computed(() => !!(props.to ?? props.href))

// Reads only the link props through the `useComponentProps` proxy, `type`,
// `disabled` and `onClick` are bound separately
const proxyLinkProps = computed(() => {
  const forwarded: Record<string, any> = {}
  for (const key of linkKeys) {
    if (key === 'type' || key === 'disabled' || key === 'onClick') continue
    const value = props[key as keyof typeof props]
    if (value !== undefined) forwarded[key] = value
  }
  return forwarded
})

const loadingAutoState = ref(false)
const formLoading = inject<Ref<boolean> | undefined>(formLoadingInjectionKey, undefined)

async function onClickWrapper(event: MouseEvent) {
  loadingAutoState.value = true
  const callbacks = Array.isArray(props.onClick) ? props.onClick : [props.onClick]
  try {
    await Promise.all(callbacks.map(fn => fn?.(event)))
  } finally {
    loadingAutoState.value = false
  }
}

const isLoading = computed(() => {
  return props.loading || (props.loadingAuto && (loadingAutoState.value || (formLoading?.value && props.type === 'submit')))
})

// Pass only the props the composable reads: a `{ ...props }` spread would walk
// every prop through the `useComponentProps` proxy and subscribe this computed
// (and `b24ui`, which reads `isLeading`) to all of them, re-running the whole tv
// pipeline on unrelated prop changes like `class`.
const { isLeading, isTrailing, leadingIconName, trailingIconName } = useComponentIcons(
  computed(() => ({
    icon: props.icon,
    trailing: props.trailing,
    trailingIcon: props.trailingIcon,
    loading: false
  }))
)

// The avatar can stay on the left when `icon` moves to the right.
const startIcon = computed(() => props.leadingIcon || ((isLeading.value || props.leading) && leadingIconName.value))
const endIcon = computed(() => (isTrailing.value && trailingIconName.value) || (props.useDropdown && icons.chevronDown))

const isLabel = computed(() => {
  let isUseSlot = false

  if (slots && !!slots.default) {
    isUseSlot = true
  }

  return (props?.label || '').length > 0 || isUseSlot
})

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv({
  extend: theme,
  ...defu({
    variants: {
      active: {
        true: {
          base: mergeClasses(appConfig.b24ui?.button?.variants?.active?.true?.base, props.activeClass)
        },
        false: {
          base: mergeClasses(appConfig.b24ui?.button?.variants?.active?.false?.base, props.inactiveClass)
        }
      }
    }
  }, appConfig.b24ui?.button || {})
})({
  color: props.color,
  depth: props.depth,
  size: buttonSize.value ?? props.size,
  noSplit: Boolean(noSplit.value),
  loading: Boolean(isLoading.value),
  useLabel: Boolean(isLabel.value),
  block: Boolean(props.block),
  normalCase: Boolean(props.normalCase),
  rounded: Boolean(props.rounded),
  useDropdown: Boolean(props.useDropdown),
  useWait: Boolean(props.useWait),
  useClock: Boolean(props.useClock),
  leading: Boolean(startIcon.value || props.avatar),
  trailing: Boolean(endIcon.value),
  fieldGroup: orientation.value,
  isAir: true
}))
</script>

<template>
  <component
    :is="isLink ? B24Link : LinkSlot"
    v-slot="{ active, ...slotProps }"
    :type="props.type"
    :disabled="props.disabled || isLoading"
    v-bind="isLink ? proxyLinkProps : { as: props.as, active: props.active }"
    custom
  >
    <B24LinkBase
      data-slot="base"
      v-bind="slotProps"
      :class="b24ui.base({
        class: [props.b24ui?.base, props.class],
        active,
        ...(active && props.activeDepth ? { depth: props.activeDepth } : {}),
        ...(active && props.activeColor ? { color: props.activeColor } : {})
      })"
      @click="onClickWrapper"
    >
      <div
        v-if="isLoading"
        data-slot="baseLoading"
        :class="b24ui.baseLoading({ class: props.b24ui?.baseLoading, active })"
      >
        <B24Icon
          v-if="props.useWait"
          :name="builtInIcons.loadingWait"
          mode="svg"
          data-slot="baseLoadingWaitIcon"
          :class="b24ui.baseLoadingWaitIcon({ class: props.b24ui?.baseLoadingWaitIcon })"
          aria-hidden="true"
        />
        <B24Icon
          v-else-if="props.useClock"
          :name="builtInIcons.loadingClock"
          mode="svg"
          data-slot="baseLoadingClockIcon"
          :class="b24ui.baseLoadingClockIcon({ class: props.b24ui?.baseLoadingClockIcon })"
          aria-hidden="true"
        />
        <B24Icon
          v-else
          :name="builtInIcons.spinner"
          mode="svg"
          data-slot="baseLoadingSpinnerIcon"
          :class="b24ui.baseLoadingSpinnerIcon({ class: props.b24ui?.baseLoadingSpinnerIcon })"
          aria-hidden="true"
        />
      </div>
      <div
        data-slot="baseLine"
        :class="[b24ui.baseLine({ class: [props.b24ui?.baseLine] }), isLoading ? 'opacity-0' : '']"
      >
        <slot name="leading" :b24ui="b24ui">
          <Component
            :is="startIcon"
            v-if="startIcon"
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

        <slot :b24ui="b24ui">
          <span v-if="props.label !== undefined && props.label !== null" data-slot="label" :class="b24ui.label({ class: props.b24ui?.label, active })">
            <span data-slot="labelInner" :class="b24ui.labelInner({ class: props.b24ui?.labelInner, active })">
              {{ props.label }}
            </span>
          </span>
        </slot>

        <slot name="trailing" :b24ui="b24ui">
          <Component
            :is="endIcon"
            v-if="endIcon"
            data-slot="trailingIcon"
            :class="b24ui.trailingIcon({ class: props.b24ui?.trailingIcon })"
            aria-hidden="true"
          />
        </slot>
      </div>
    </B24LinkBase>
  </component>
</template>
