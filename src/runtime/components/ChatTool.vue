<script lang="ts">
import type { CollapsibleRootProps } from 'reka-ui'
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/chat-tool'
import type { IconProp } from '../types/icons'
import type { ButtonProps } from './Button.vue'
import type { ChatShimmerProps } from './ChatShimmer.vue'
import type { ComponentConfig } from '../types/tv'

type ChatTool = ComponentConfig<typeof theme, AppConfig, 'chatTool'>

export interface ChatToolProps extends Pick<CollapsibleRootProps, 'defaultOpen' | 'open' | 'disabled' | 'unmountOnHide'> {
  /**
   * The text content to display.
   */
  text?: string
  /**
   * The suffix text displayed after the main text.
   */
  suffix?: string
  /**
   * The icon displayed next to the trigger.
   * @IconifyIcon
   */
  icon?: IconProp
  /**
   * Whether the tool is in a loading state.
   * @defaultValue false
   */
  loading?: boolean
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
   * The icon displayed when loading. Overrides `useWait` / `useClock`.
   * @defaultValue `i-bx24-specialized-spinner`
   * @IconifyIcon
   */
  loadingIcon?: IconProp
  /**
   * Whether the tool call failed.
   * @defaultValue false
   */
  error?: boolean
  /**
   * The icon displayed when the tool call failed.
   * @defaultValue icons.caution
   * @IconifyIcon
   */
  errorIcon?: IconProp
  /**
   * Whether the tool content is currently streaming.
   * @defaultValue false
   */
  streaming?: boolean
  /**
   * The visual variant of the tool display.
   * @defaultValue 'inline'
   */
  variant?: ChatTool['variants']['variant']
  /**
   * The position of the chevron icon.
   * @defaultValue 'trailing'
   */
  chevron?: 'leading' | 'trailing'
  /**
   * The icon displayed as the chevron.
   * @defaultValue icons.chevronDown
   * @IconifyIcon
   */
  chevronIcon?: IconProp
  /**
   * Customize the [`ChatShimmer`](https://bitrix24.github.io/b24ui/docs/components/chat-shimmer/) component when streaming.
   */
  shimmer?: Partial<Omit<ChatShimmerProps, 'text'>>
  /**
   * Display a list of actions below the trigger, useful for tool approval flows.
   * `{ size: 'xs' }`{lang="ts-type"}
   */
  actions?: ButtonProps[]
  class?: any
  b24ui?: ChatTool['slots']
}

export interface ChatToolEmits {
  'update:open': [value: boolean]
}

export interface ChatToolSlots {
  default?(props: { open: boolean }): VNode[]
  actions?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { CollapsibleRoot, CollapsibleTrigger, CollapsibleContent } from 'reka-ui'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { omitUnsafeAttrs } from '../utils'
import { tv } from '../utils/tv'
import { useThemeIcons } from '../composables/useThemeIcons'
import B24Button from './Button.vue'
import B24ChatShimmer from './ChatShimmer.vue'
import B24Icon from './Icon.vue'
import { builtInIcons } from '../dictionary/built-in-icons'

const icons = useThemeIcons()

defineOptions({ inheritAttrs: false })

const _props = withDefaults(defineProps<ChatToolProps>(), {
  open: undefined,
  loading: false,
  error: false,
  streaming: false,
  variant: 'inline',
  chevron: 'trailing',
  unmountOnHide: false
})
const emits = defineEmits<ChatToolEmits>()
const slots = defineSlots<ChatToolSlots>()

const props = useComponentProps('chatTool', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ChatTool['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.chatTool)({
  variant: props.variant,
  chevron: props.chevron,
  loading: Boolean(props.loading),
  error: Boolean(props.error) && !props.loading,
  useWait: Boolean(props.useWait),
  useClock: Boolean(props.useClock)
}))

const isControlled = computed(() => props.open !== undefined)
const internalOpen = ref(props.defaultOpen ?? false)
const resolvedOpen = computed(() => isControlled.value ? props.open : internalOpen.value)

function setOpen(value: boolean) {
  internalOpen.value = value
  emits('update:open', value)
}

// Read on every render, `slots` isn't reactive and a conditional default slot can appear later
const hasContent = () => !!slots.default

// Auto-open when actions first appear (e.g. a pending tool approval) so the content
// is visible while the user decides. Uncontrolled only, respects an explicit `defaultOpen`,
// and fires once so the user can still collapse it.
watch(() => !!props.actions?.length, (hasActions) => {
  if (hasActions && hasContent() && props.open === undefined && props.defaultOpen === undefined) {
    internalOpen.value = true
  }
}, { immediate: true })

const resolvedLoadingIcon = computed(() => {
  if (props.loadingIcon) return props.loadingIcon
  if (props.useWait) return builtInIcons.loadingWait
  if (props.useClock) return builtInIcons.loadingClock

  return builtInIcons.spinner
})
const resolvedIcon = computed(() => {
  if (props.loading) return resolvedLoadingIcon.value
  if (props.error) return props.errorIcon || icons.caution

  return props.icon
})
const chevronIconName = computed(() => props.chevronIcon || icons.chevronDown)
</script>

<template>
  <CollapsibleRoot
    v-slot="{ open: isOpen }"
    :open="resolvedOpen"
    :disabled="props.disabled"
    :unmount-on-hide="props.unmountOnHide"
    data-slot="root"
    :class="b24ui.root({ class: [props.b24ui?.root, props.class] })"
    v-bind="omitUnsafeAttrs($attrs)"
    @update:open="setOpen"
  >
    <CollapsibleTrigger as-child :disabled="!hasContent()">
      <button
        type="button"
        data-slot="trigger"
        :class="b24ui.trigger({ class: props.b24ui?.trigger })"
      >
        <span v-if="resolvedIcon || (hasContent() && props.chevron === 'leading')" data-slot="leading" :class="b24ui.leading({ class: props.b24ui?.leading })">
          <B24Icon
            v-if="resolvedIcon"
            :name="resolvedIcon"
            :mode="props.loading && !props.loadingIcon ? 'svg' : undefined"
            data-slot="leadingIcon"
            :class="b24ui.leadingIcon({ class: props.b24ui?.leadingIcon, alone: !(hasContent() && props.chevron === 'leading') })"
          />
          <Component
            :is="chevronIconName"
            v-if="hasContent() && props.chevron === 'leading'"
            data-slot="chevronIcon"
            :class="b24ui.chevronIcon({ class: props.b24ui?.chevronIcon, alone: !resolvedIcon })"
          />
        </span>

        <span data-slot="label" :class="b24ui.label({ class: props.b24ui?.label })">
          <B24ChatShimmer v-if="props.streaming && props.text" :text="props.text" v-bind="props.shimmer" />
          <template v-else>{{ props.text }}</template>
          <span v-if="props.suffix" data-slot="suffix" :class="b24ui.suffix({ class: props.b24ui?.suffix })">{{ props.suffix }}</span>
        </span>

        <Component
          :is="chevronIconName"
          v-if="hasContent() && props.chevron === 'trailing'"
          data-slot="trailingIcon"
          :class="b24ui.trailingIcon({ class: props.b24ui?.trailingIcon })"
        />
      </button>
    </CollapsibleTrigger>

    <CollapsibleContent data-slot="content" :class="b24ui.content({ class: props.b24ui?.content })">
      <div data-slot="body" :class="b24ui.body({ class: props.b24ui?.body })">
        <slot :open="isOpen" />
      </div>
    </CollapsibleContent>

    <div
      v-if="props.actions?.length || !!slots.actions"
      data-slot="actions"
      :data-state="hasContent() && isOpen ? 'open' : 'closed'"
      :class="b24ui.actions({ class: props.b24ui?.actions })"
    >
      <slot name="actions">
        <B24Button v-for="(action, index) in props.actions" :key="index" size="xs" v-bind="action" />
      </slot>
    </div>
  </CollapsibleRoot>
</template>
