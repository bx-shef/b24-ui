<script lang="ts">
import type { AppConfig } from '@nuxt/schema'
import type { VNode } from 'vue'
import theme from '#build/b24ui/chat-turn'
import type { TurnTiming } from '../utils/turnClock'
import type { ComponentConfig } from '../types/tv'

type ChatTurn = ComponentConfig<typeof theme, AppConfig, 'chatTurn'>

export type ChatTurnStatus = 'pending' | 'running' | 'completed' | 'stopped' | 'error'
export interface ChatTurnStep {
  id: string
  label: string
  status: ChatTurnStatus
  detail?: string
}
export interface ChatTurnProps {
  status: ChatTurnStatus
  /** Tool calls in execution order. */
  steps?: ChatTurnStep[]
  /** Public progress notes. */
  reasoning?: string
  /** Start time (Unix milliseconds) or a fixed duration in seconds. */
  metadata?: TurnTiming
  label?: string
  stoppable?: boolean
  open?: boolean
  defaultOpen?: boolean
  class?: any
  b24ui?: ChatTurn['slots']
}
export interface ChatTurnEmits {
  'stop': []
  'update:open': [open: boolean]
}
export interface ChatTurnSlots {
  leading?(): VNode[]
  default?(props: { status: ChatTurnStatus }): VNode[]
  step?(props: { step: ChatTurnStep }): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { useLocale } from '../composables/useLocale'
import { useTurnClock } from '../utils/turnClock'
import { tv } from '../utils/tv'
import B24ChatReasoning from './ChatReasoning.vue'
import B24ChatTool from './ChatTool.vue'
import B24ChatShimmer from './ChatShimmer.vue'
import B24Button from './Button.vue'
import { useThemeIcons } from '../composables/useThemeIcons'
import { turnLabel } from '../utils/turnLabel'

const icons = useThemeIcons()

const _props = withDefaults(defineProps<ChatTurnProps>(), { open: undefined })
const props = useComponentProps('chatTurn', _props, theme)
const emit = defineEmits<ChatTurnEmits>()
defineSlots<ChatTurnSlots>()
const { t, locale } = useLocale()
const active = computed(() => props.status === 'pending' || props.status === 'running')
const clock = useTurnClock(() => props.metadata, () => active.value)
const summary = computed(() => [
  props.label || turnLabel(locale.value, props.status),
  clock.value,
  props.steps?.length && turnLabel(locale.value, 'tools', props.steps.length)
].filter(Boolean).join(' · '))
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as ChatTurn['AppConfig']
// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.chatTurn)())
</script>

<template>
  <div data-slot="root" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <span class="sr-only" role="status">{{ turnLabel(locale, props.status) }}</span>
    <div data-slot="header" :class="b24ui.header({ class: props.b24ui?.header })">
      <span v-if="$slots.leading" data-slot="leading" :class="b24ui.leading({ class: props.b24ui?.leading })"><slot name="leading" /></span>
      <B24ChatReasoning
        v-if="props.reasoning || props.steps?.length"
        :text="props.reasoning || summary"
        :label="summary"
        :open="props.open"
        :default-open="props.defaultOpen"
        :class="b24ui.progress({ class: props.b24ui?.progress })"
        :b24ui="{ trigger: b24ui.trigger({ class: props.b24ui?.trigger }), label: b24ui.label({ class: props.b24ui?.label }) }"
        @update:open="emit('update:open', $event)"
      >
        <p v-if="props.reasoning" class="wrap-anywhere">{{ props.reasoning }}</p>
        <ol v-if="props.steps?.length" data-slot="steps" :class="b24ui.steps({ class: props.b24ui?.steps })">
          <li v-for="step in props.steps" :key="step.id" data-slot="step" :class="b24ui.step({ class: props.b24ui?.step })">
            <slot name="step" :step="step">
              <B24ChatTool
                :text="step.label"
                :b24ui="{ trigger: 'min-h-11', label: 'min-w-0 whitespace-normal wrap-anywhere text-start' }"
                :suffix="turnLabel(locale, step.status)"
                :loading="active && step.status === 'running'"
                :error="step.status === 'error'"
              >
                <template v-if="step.detail" #default>{{ step.detail }}</template>
              </B24ChatTool>
            </slot>
          </li>
        </ol>
      </B24ChatReasoning>
      <div v-else :class="[b24ui.progress({ class: props.b24ui?.progress }), 'flex items-center min-h-11']">
        <B24ChatShimmer v-if="active" :text="summary" :class="b24ui.label({ class: props.b24ui?.label })" />
        <span v-else :class="b24ui.label({ class: props.b24ui?.label })">{{ summary }}</span>
      </div>
      <B24Button
        v-if="active && props.stoppable"
        type="button"
        color="air-secondary-accent-2"
        :class="b24ui.stop({ class: props.b24ui?.stop })"
        rounded
        :icon="icons.stop"
        :aria-label="t('chatPromptSubmit.stop')"
        @click="emit('stop')"
      />
    </div>
    <div v-if="$slots.default" data-slot="answer" :class="b24ui.answer({ class: props.b24ui?.answer })">
      <slot :status="props.status" />
    </div>
  </div>
</template>
