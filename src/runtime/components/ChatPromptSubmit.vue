<script lang="ts">
import type { ChatStatus } from 'ai'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/chat-prompt-submit'
import type { IconProp } from '../types/icons'
import type { ButtonProps, ButtonSlots } from './Button.vue'
import type { LinkPropsKeys } from './Link.vue'
import type { ComponentConfig } from '../types/tv'

type ChatPromptSubmit = ComponentConfig<typeof theme, AppConfig, 'chatPromptSubmit'>

export interface ChatPromptSubmitProps extends Omit<ButtonProps, LinkPropsKeys | 'icon' | 'color'> {
  status?: ChatStatus
  /**
   * The icon displayed in the button when the status is `ready`. Set to `false` to hide the icon.
   * @defaultValue icons.imSend
   * @IconComponent
   */
  icon?: IconProp | false
  /**
   * The color of the button when the status is `ready`.
   * @defaultValue 'air-primary'
   */
  color?: ButtonProps['color']
  /**
   * The icon displayed in the button when the status is `streaming`.
   * @defaultValue icons.stop
   * @IconComponent
   */
  streamingIcon?: IconProp
  /**
   * The color of the button when the status is `streaming`.
   * @defaultValue 'air-secondary-accent-2'
   */
  streamingColor?: ButtonProps['color']
  /**
   * The icon displayed in the button when the status is `submitted`.
   * @defaultValue icons.stop
   * @IconComponent
   */
  submittedIcon?: IconProp
  /**
   * The color of the button when the status is `submitted`.
   * @defaultValue 'air-secondary-no-accent'
   */
  submittedColor?: ButtonProps['color']
  /**
   * The icon displayed in the button when the status is `error`.
   * @defaultValue icons.reload
   * @IconComponent
   */
  errorIcon?: IconProp
  /**
   * The color of the button when the status is `error`.
   * @defaultValue 'air-primary-alert'
   */
  errorColor?: ButtonProps['color']
  b24ui?: ChatPromptSubmit['slots'] & ButtonProps['b24ui']
  class?: any
}

export interface ChatPromptSubmitEmits {
  stop: [event: MouseEvent]
  reload: [event: MouseEvent]
}
</script>

<script setup lang="ts">
import { computed, inject } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { useForwardProps } from '../composables/useForwardProps'
import { useLocale } from '../composables/useLocale'
import { transformUI } from '../utils'
import { chatPromptSubmitInjectionKey } from '../utils/chat'
import { tv } from '../utils/tv'
import { useThemeIcons } from '../composables/useThemeIcons'
import B24Button from './Button.vue'

const icons = useThemeIcons()

defineOptions({ inheritAttrs: false })

const _props = withDefaults(defineProps<ChatPromptSubmitProps>(), {
  status: 'ready',
  color: 'air-primary',
  streamingColor: 'air-secondary-accent-2',
  submittedColor: 'air-secondary-no-accent',
  errorColor: 'air-primary-alert'
})
const emits = defineEmits<ChatPromptSubmitEmits>()
const slots = defineSlots<ButtonSlots>()

const props = useComponentProps('chatPromptSubmit', _props, theme)

const { t } = useLocale()
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ChatPromptSubmit['AppConfig']

// @memo we not use `variant`, `streamingVariant`, `submittedVariant`, `errorVariant`
const buttonProps = useForwardProps(reactiveOmit(props, 'icon', 'color', 'status', 'disabled', 'streamingIcon', 'streamingColor', 'submittedIcon', 'submittedColor', 'errorIcon', 'errorColor', 'class', 'b24ui'))

// Inside a `UChatPrompt` that would queue or send what is typed, the button submits it instead of stopping or retrying
const prompt = inject(chatPromptSubmitInjectionKey, undefined)
const currentStatus = computed(() => prompt?.value.queue || (props.status === 'error' && prompt?.value.send) ? 'ready' : props.status)

const disabled = computed(() => currentStatus.value === 'ready' ? props.disabled : false)

const statusButtonProps = computed(() => ({
  ready: {
    icon: props.icon === false ? undefined : (props.icon ?? icons.imSend),
    color: props.color,
    type: 'submit' as const
  },
  submitted: {
    icon: props.submittedIcon || icons.stop,
    color: props.submittedColor,
    onClick(e) {
      emits('stop', e)
    }
  },
  streaming: {
    icon: props.streamingIcon || icons.stop,
    color: props.streamingColor,
    onClick(e) {
      emits('stop', e)
    }
  },
  error: {
    icon: props.errorIcon || icons.reload,
    color: props.errorColor,
    onClick(e) {
      emits('reload', e)
    }
  }
} satisfies { [key: string]: ButtonProps })[currentStatus.value])

const ariaLabel = computed(() => ({
  ready: t('chatPromptSubmit.label'),
  submitted: t('chatPromptSubmit.stop'),
  streaming: t('chatPromptSubmit.stop'),
  error: t('chatPromptSubmit.reload')
})[currentStatus.value])

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.chatPromptSubmit)())
</script>

<template>
  <B24Button
    v-bind="{
      ...buttonProps,
      ...statusButtonProps,
      disabled,
      'aria-label': ariaLabel,
      'rounded': true,
      ...$attrs
    }"
    data-slot="base"
    :class="b24ui.base({ class: [props.b24ui?.base, props.class] })"
    :b24ui="transformUI(b24ui, props.b24ui)"
  >
    <template v-for="(_, name) in slots" #[name]="slotData">
      <slot :name="name" v-bind="slotData" />
    </template>
  </B24Button>
</template>
