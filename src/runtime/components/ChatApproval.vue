<script lang="ts">
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/chat-approval'
import type { ComponentConfig } from '../types/tv'

type ChatApproval = ComponentConfig<typeof theme, AppConfig, 'chatApproval'>

export interface ChatApprovalField {
  label: string
  before?: string
  after: string
}
export interface ChatApprovalAction {
  id: string
  title: string
  fields: ChatApprovalField[]
  status?: 'pending' | 'running' | 'success' | 'error' | 'rejected'
  result?: string
}
export interface ChatApprovalProps {
  /** Immutable identifier of the server-side approval request. */
  approvalId: string
  /** One action or a batch of up to 50 actions, in execution order. */
  actions: ChatApprovalAction[]
  /** Absolute Unix deadline in milliseconds. */
  expiresAt?: number
  /** Persisted decision for a restored message. */
  decision?: 'approved' | 'rejected'
  disabled?: boolean
  class?: any
  b24ui?: ChatApproval['slots']
}
export interface ChatApprovalEmits {
  approve: [id: string]
  reject: [id: string]
}
</script>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, useTemplateRef, watch } from 'vue'
import { useAppConfig } from '#imports'
import { useComponentProps, useComponentTheme } from '../composables/useComponentProps'
import { useLocale } from '../composables/useLocale'
import en from '../locale/en'
import { tv } from '../utils/tv'
import B24Button from './Button.vue'

const _props = defineProps<ChatApprovalProps>()
const props = useComponentProps('chatApproval', _props, theme)
const emit = defineEmits<ChatApprovalEmits>()
const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as ChatApproval['AppConfig']
// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.chatApproval)())
const { locale } = useLocale()
const labels = computed(() => locale.value.messages.chatApproval ?? en.messages.chatApproval!)

function present(value: unknown) {
  return typeof value === 'string' && !!value.trim()
}
const valid = computed(() => {
  const rows = props.actions
  return present(props.approvalId) && Array.isArray(rows) && rows.length > 0 && rows.length <= 50
    && Array.from(rows).every(row => present(row?.id) && present(row.title)
      && (!row.status || ['pending', 'running', 'success', 'error', 'rejected'].includes(row.status))
      && Array.isArray(row.fields) && row.fields.length > 0
      && Array.from(row.fields).every(f => present(f?.label) && present(f.after) && (f.before === undefined || present(f.before))))
    && new Set(rows.map(row => row.id)).size === rows.length
})
const items = computed(() => valid.value ? props.actions : [])
const fingerprint = computed(() => JSON.stringify(items.value.map(row => [
  row.id, row.title, row.fields.map(f => [f.label, f.before, f.after])
])))
const original = ref(fingerprint.value)
// A reused message view may return to an earlier tool call before persistence completes.
const decisions = reactive(new Map<string, 'approved' | 'rejected' | 'invalid'>())
const now = ref<number>()
const response = computed(() => props.decision ?? decisions.get(props.approvalId))
const finished = computed(() => items.value.filter(row => row.status && row.status !== 'pending' && row.status !== 'running').length)
const started = computed(() => items.value.some(row => (row.status && row.status !== 'pending') || row.result != null))
const remaining = computed(() => {
  if (props.expiresAt == null || now.value == null) return
  return Number.isFinite(props.expiresAt) ? Math.max(0, Math.ceil((props.expiresAt - now.value) / 1000)) : 0
})
const state = computed(() => {
  if (!valid.value || original.value !== fingerprint.value) return 'invalid'
  if (response.value === 'rejected') return 'rejected'
  if (started.value) {
    if (finished.value < items.value.length) return 'running'
    return items.value.every(row => row.status === 'success') ? 'success' : 'error'
  }
  if (response.value) return response.value
  return remaining.value === 0 ? 'expired' : 'pending'
})
const summaryText = computed(() => {
  if (state.value === 'running') return labels.value.running + ' · ' + finished.value + '/' + items.value.length
  if (state.value !== 'success' && state.value !== 'error') return labels.value[state.value]
  const outcomes = ['success', 'rejected', 'error'] as const
  return outcomes.flatMap((status) => {
    const count = items.value.filter(row => row.status === status).length
    return count ? [labels.value[status] + ' · ' + count + '/' + items.value.length] : []
  }).join(' · ')
})
const blocked = computed(() => props.disabled || (props.expiresAt != null && now.value == null))
const summary = useTemplateRef<HTMLElement>('summary')
watch(() => props.approvalId, () => {
  original.value = fingerprint.value
})
watch([() => props.approvalId, () => props.decision, started], ([id, saved, executing]) => {
  if (saved) decisions.set(id, saved)
  else if (executing && !decisions.has(id)) decisions.set(id, 'invalid')
}, { immediate: true })
watch(state, (next, prev) => {
  const target = summary.value
  if (prev === 'pending' && next !== 'pending' && target?.parentElement?.contains(target.ownerDocument.activeElement)) {
    target.focus({ preventScroll: true })
  }
})
onMounted(() => {
  watch([() => props.expiresAt, () => props.approvalId, state], ([deadline], _, cleanup) => {
    now.value = Date.now()
    if (deadline == null || state.value !== 'pending') return
    const timer = setInterval(() => {
      now.value = Date.now()
    }, 1000)
    cleanup(() => clearInterval(timer))
  }, { immediate: true })
})

function respond(approve: boolean) {
  now.value = Date.now()
  if (blocked.value || state.value !== 'pending') return
  decisions.set(props.approvalId, approve ? 'approved' : 'rejected')
  if (approve) emit('approve', props.approvalId)
  else emit('reject', props.approvalId)
}
</script>

<template>
  <div data-slot="root" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <div ref="summary" tabindex="-1" data-slot="header" :class="b24ui.header({ class: props.b24ui?.header })">
      <span role="status">{{ summaryText }}</span>
      <span v-if="state === 'pending' && remaining" role="timer" dir="ltr">{{ Math.floor(remaining / 60) }}:{{ String(remaining % 60).padStart(2, '0') }}</span>
    </div>
    <ol v-if="state !== 'invalid'" data-slot="list" :class="b24ui.list({ class: props.b24ui?.list })">
      <li v-for="(row, i) in items" :key="row.id" data-slot="item" :class="b24ui.item({ class: props.b24ui?.item })">
        <p :class="b24ui.title({ class: props.b24ui?.title })">
          <span v-if="items.length > 1">{{ i + 1 }}. </span><bdi>{{ row.title }}</bdi>
        </p>
        <dl :class="b24ui.fields({ class: props.b24ui?.fields })">
          <div v-for="(field, j) in row.fields" :key="j" :class="b24ui.field({ class: props.b24ui?.field })">
            <dt class="font-medium">{{ field.label }}</dt>
            <dd :class="b24ui.value({ class: props.b24ui?.value })">
              <template v-if="field.before !== undefined">
                <span class="sr-only">{{ labels.before }} </span><bdi>{{ field.before }}</bdi>
                <span aria-hidden="true"> → </span><span class="sr-only">{{ labels.after }} </span>
              </template>
              <bdi>{{ field.after }}</bdi>
            </dd>
          </div>
        </dl>
        <p v-if="started" :class="b24ui.hint({ class: props.b24ui?.hint })">
          {{ labels[row.status ?? 'pending'] }}<template v-if="row.result"> · <bdi>{{ row.result }}</bdi></template>
        </p>
      </li>
    </ol>
    <div v-if="state === 'pending'" :key="props.approvalId" data-slot="actions" :class="b24ui.actions({ class: props.b24ui?.actions })">
      <B24Button
        type="button"
        color="air-primary"
        :label="labels.approve"
        :class="b24ui.button({ class: props.b24ui?.button })"
        :disabled="blocked"
        @click="respond(true)"
      />
      <B24Button
        type="button"
        color="air-secondary-no-accent"
        :label="labels.reject"
        :class="b24ui.button({ class: props.b24ui?.button })"
        :disabled="blocked"
        @click="respond(false)"
      />
    </div>
  </div>
</template>
