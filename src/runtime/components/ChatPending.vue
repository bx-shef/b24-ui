<script lang="ts">
import type { AppConfig } from '@nuxt/schema'
import type { VNode } from 'vue'
import theme from '#build/b24ui/chat-pending'
import type { ComponentConfig } from '../types/tv'
import type { TurnTiming } from '../utils/turnClock'

type ChatPending = ComponentConfig<typeof theme, AppConfig, 'chatPending'>

export interface ChatPendingProps {
  label?: string
  /** Start time (Unix milliseconds) or a fixed duration in seconds. */
  metadata?: TurnTiming
  stoppable?: boolean
  class?: any
  b24ui?: ChatPending['slots']
}
export interface ChatPendingEmits {
  stop: []
}
export interface ChatPendingSlots {
  leading?(): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { useLocale } from '../composables/useLocale'
import { useTurnClock } from '../utils/turnClock'
import { tv } from '../utils/tv'
import B24ChatShimmer from './ChatShimmer.vue'
import B24Button from './Button.vue'
import { useThemeIcons } from '../composables/useThemeIcons'
import { turnLabel } from '../utils/turnLabel'

const icons = useThemeIcons()

const _props = defineProps<ChatPendingProps>()
const props = useComponentProps('chatPending', _props, theme)
const emit = defineEmits<ChatPendingEmits>()
defineSlots<ChatPendingSlots>()
const { t, locale } = useLocale()
const clock = useTurnClock(() => props.metadata, () => true)
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ChatPending['AppConfig']
// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.chatPending)())
</script>

<template>
  <div data-slot="root" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <span v-if="$slots.leading" data-slot="leading" :class="b24ui.leading({ class: props.b24ui?.leading })"><slot name="leading" /></span>
    <B24ChatShimmer role="status" data-slot="label" :text="props.label || turnLabel(locale, 'pending')" :class="b24ui.label({ class: props.b24ui?.label })" />
    <span v-if="clock" data-slot="duration" dir="ltr" :class="b24ui.duration({ class: props.b24ui?.duration })">{{ clock }}</span>
    <B24Button
      v-if="props.stoppable"
      type="button"
      color="air-secondary-no-accent"
      :class="b24ui.stop({ class: props.b24ui?.stop })"
      rounded
      :icon="icons.stop"
      :aria-label="t('chatPromptSubmit.stop')"
      @click="emit('stop')"
    />
  </div>
</template>
