<script lang="ts">
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/chat-ask'
import type { ComponentConfig } from '../types/tv'

type ChatAsk = ComponentConfig<typeof theme, AppConfig, 'chatAsk'>

export interface ChatAskQuestion {
  question: string
  options?: { label: string, description?: string }[]
  multiSelect?: boolean
  allowCustom?: boolean
}
export interface ChatAskAnswer {
  selected: string[]
  custom?: string
}
export type ChatAskOutput = { answers: ChatAskAnswer[], decision?: never } | { decision: 'no', answers: [] }
export interface ChatAskProps {
  /** Stable identifier for this tool call. Change it to start a new request. */
  requestId: string
  questions: ChatAskQuestion[]
  /** Absolute Unix time in milliseconds. */
  expiresAt?: number
  /** Persisted output, displayed read-only even after expiry. */
  output?: ChatAskOutput
  disabled?: boolean
  skippable?: boolean
  class?: any
  b24ui?: ChatAsk['slots']
}
export interface ChatAskEmits {
  submit: [output: ChatAskOutput]
}
</script>

<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useAppConfig } from '#imports'
import { useComponentProps, useComponentTheme } from '../composables/useComponentProps'
import { useIMEGuard } from '../composables/useIMEGuard'
import { useLocale } from '../composables/useLocale'
import en from '../locale/en'
import { tv } from '../utils/tv'
import B24RadioGroup from './RadioGroup.vue'
import B24CheckboxGroup from './CheckboxGroup.vue'
import B24Input from './Input.vue'
import B24Button from './Button.vue'

const _props = withDefaults(defineProps<ChatAskProps>(), { skippable: true })
const props = useComponentProps('chatAsk', _props, theme)
const emit = defineEmits<ChatAskEmits>()
const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as ChatAsk['AppConfig']
// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.chatAsk)())
const { locale } = useLocale()
const labels = computed(() => locale.value.messages.chatAsk ?? en.messages.chatAsk!)
const submitted = ref<ChatAskOutput>()
const result = computed(() => props.output ?? submitted.value)
const now = ref<number>()
const remaining = computed(() => {
  if (props.expiresAt == null || now.value == null) return
  if (!Number.isFinite(props.expiresAt)) return 0
  return Math.max(0, Math.ceil((props.expiresAt - now.value) / 1000))
})
const expired = computed(() => remaining.value === 0)
const blocked = computed(() => !!props.disabled || !!result.value || expired.value || (props.expiresAt != null && now.value == null))

const status = useTemplateRef<HTMLElement>('status')
watch(() => !!result.value || expired.value, (finished) => {
  const target = status.value
  if (finished && target?.parentElement?.contains(target.ownerDocument.activeElement)) {
    target.focus({ preventScroll: true })
  }
})

onMounted(() => {
  watch([() => props.expiresAt, result, () => props.requestId], ([deadline, output], _, cleanup) => {
    now.value = Date.now()
    if (deadline == null || output || expired.value) return
    const timer = setInterval(() => {
      now.value = Date.now()
      if (expired.value) clearInterval(timer)
    }, 1000)
    cleanup(() => clearInterval(timer))
  }, { immediate: true })
})

const groups = computed(() => props.questions.map((q) => {
  const options = q.options?.map(o => ({ label: o.label, description: o.description, value: 'option:' + o.label })) ?? []
  if (q.allowCustom !== false) options.push({ value: 'custom', label: labels.value.custom, description: undefined })
  return { ...q, options }
}))
const singles = ref<Record<number, string>>({})
const multiples = ref<Record<number, string[]>>({})
const custom = ref<Record<number, string>>({})
watch(() => props.requestId, () => {
  submitted.value = undefined
  singles.value = {}
  multiples.value = {}
  custom.value = {}
}, { flush: 'sync' })

function chosen(i: number, value: string) {
  return groups.value[i]?.multiSelect ? multiples.value[i]?.includes(value) : singles.value[i] === value
}
function own(i: number) {
  const group = groups.value[i]!
  return group.allowCustom !== false && (group.options.length === 1 || chosen(i, 'custom'))
}
const answers = computed(() => groups.value.map((group, i) => {
  const selected = group.options.filter(o => o.value !== 'custom' && chosen(i, o.value)).map(o => o.label)
  return own(i) ? { selected, custom: custom.value[i]?.trim() ?? '' } : { selected }
}))
const ready = computed(() => answers.value.length > 0 && answers.value.every(a => a.custom != null ? !!a.custom : a.selected.length > 0))

const { onKeydown: onEnter, onCompositionEnd } = useIMEGuard((event) => {
  event.stopPropagation()
  submit(false)
})

function submit(skip: boolean) {
  now.value = Date.now()
  if (blocked.value || !groups.value.length || (skip ? !props.skippable : !ready.value)) return
  const output: ChatAskOutput = skip ? { decision: 'no', answers: [] } : { answers: answers.value }
  submitted.value = output
  emit('submit', output)
}
</script>

<template>
  <div v-if="groups.length" :key="props.requestId" data-slot="root" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <div ref="status" role="status" tabindex="-1" class="empty:sr-only" :class="b24ui.hint({ class: props.b24ui?.hint })">
      <template v-if="result">{{ result.decision === 'no' ? labels.skipped : labels.answered }}</template>
      <template v-else-if="expired">{{ labels.expired }}</template>
    </div>
    <span v-if="!result && remaining" role="timer" :class="b24ui.hint({ class: props.b24ui?.hint })" dir="ltr">{{ Math.floor(remaining / 60) }}:{{ String(remaining % 60).padStart(2, '0') }}</span>
    <div v-for="(group, i) in groups" :key="i" data-slot="question" :class="b24ui.question({ class: props.b24ui?.question })">
      <p :class="b24ui.title({ class: props.b24ui?.title })">{{ group.question }}</p>
      <template v-if="result">
        <p v-if="result.answers[i]">{{ [...result.answers[i]!.selected, result.answers[i]!.custom].filter(Boolean).join(', ') }}</p>
      </template>
      <template v-else-if="!expired">
        <template v-if="group.options.length && !(group.options.length === 1 && own(i))">
          <B24CheckboxGroup
            v-if="group.multiSelect"
            v-model="multiples[i]"
            :items="group.options"
            variant="card"
            :aria-label="group.question"
            :disabled="blocked"
            :b24ui="{ item: b24ui.item({ class: props.b24ui?.item }) }"
          />
          <B24RadioGroup
            v-else
            v-model="singles[i]"
            :items="group.options"
            variant="card"
            :aria-label="group.question"
            :disabled="blocked"
            :b24ui="{ item: b24ui.item({ class: props.b24ui?.item }) }"
          />
        </template>
        <B24Input
          v-if="own(i)"
          v-model="custom[i]"
          :aria-label="group.question + ' — ' + labels.custom"
          :placeholder="labels.custom"
          :disabled="blocked"
          :maxlength="500"
          :b24ui="{ base: 'min-h-11' }"
          @keydown.enter="onEnter"
          @compositionend="onCompositionEnd"
        />
      </template>
    </div>
    <div v-if="!result && !expired" data-slot="actions" :class="b24ui.actions({ class: props.b24ui?.actions })">
      <B24Button
        type="button"
        color="air-primary"
        :label="labels.send"
        :class="b24ui.button({ class: props.b24ui?.button })"
        :disabled="blocked || !ready"
        @click="submit(false)"
      />
      <B24Button
        v-if="props.skippable"
        type="button"
        color="air-secondary-no-accent"
        :class="b24ui.button({ class: props.b24ui?.button })"
        :label="labels.skip"
        :disabled="blocked"
        @click="submit(true)"
      />
    </div>
  </div>
</template>
