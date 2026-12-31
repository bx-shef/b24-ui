<script lang="ts">
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/copy-button'
import type { ComponentConfig } from '../types/tv'

type CopyButton = ComponentConfig<typeof theme, AppConfig, 'copyButton'>

export type CopyButtonError = 'failed' | 'unavailable'
export interface CopyButtonProps {
  /** Plain text written on activation, including whitespace. */
  text: string
  /** Accessible action name, also displayed unless iconOnly is set. */
  label?: string
  iconOnly?: boolean
  disabled?: boolean
  class?: any
  b24ui?: CopyButton['slots']
}
export interface CopyButtonEmits {
  copied: []
  error: [reason: CopyButtonError]
}
</script>

<script setup lang="ts">
import { computed, nextTick, onScopeDispose, ref, useTemplateRef, watch } from 'vue'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { useLocale } from '../composables/useLocale'
import { useThemeIcons } from '../composables/useThemeIcons'
import en from '../locale/en'
import { copySelection } from '../utils/copySelection'
import { tv } from '../utils/tv'
import B24Button from './Button.vue'

const icons = useThemeIcons()

const _props = defineProps<CopyButtonProps>()
const props = useComponentProps('copyButton', _props, theme)
const emit = defineEmits<CopyButtonEmits>()
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as CopyButton['AppConfig']
// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.copyButton)())

const { locale } = useLocale()
const labels = computed(() => locale.value.messages.copyButton ?? en.messages.copyButton!)
const name = computed(() => props.label || labels.value.copy)
const feedback = ref<'copied' | 'error' | 'unavailable'>()
const root = useTemplateRef<HTMLElement>('root')
const writing = ref(false)
const blocked = computed(() => props.disabled || !props.text || writing.value)
let timer: ReturnType<typeof setTimeout> | undefined
let revision = 0

// A streamed replacement can reuse this instance while the browser still
// awaits permission to write an older snapshot.
function reset() {
  revision++
  clearTimeout(timer)
  feedback.value = undefined
}
watch([() => props.text, () => props.disabled], reset, { flush: 'sync' })
onScopeDispose(reset)

async function copy() {
  if (blocked.value) return
  reset()
  const current = revision
  const text = props.text
  writing.value = true
  let reason: CopyButtonError | undefined
  try {
    // Keep the write in the original user activation, before any awaits.
    const clipboard = navigator.clipboard
    if (typeof clipboard?.writeText !== 'function') reason = 'unavailable'
    else await clipboard.writeText(text)
  } catch {
    reason = 'failed'
  }
  if (reason) {
    // A rejected write may race a queued prop update or unmount.
    await nextTick()
    if (current === revision && root.value) {
      try {
        if (copySelection(text, root.value, () => current === revision)) reason = undefined
      } catch {
        // Keep the original error category when legacy copying also fails.
      }
    }
  }
  // Flush the empty live region even for repeated synchronous failures.
  await nextTick()
  writing.value = false
  if (current !== revision) return
  feedback.value = reason === 'failed' ? 'error' : reason ?? 'copied'
  timer = setTimeout(reset, 2500)
  if (reason) emit('error', reason)
  else emit('copied')
}
</script>

<template>
  <span ref="root" data-slot="root" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <B24Button
      type="button"
      color="air-secondary-no-accent"
      :icon="feedback === 'copied' ? icons.copyCheck : icons.copy"
      :label="props.iconOnly ? undefined : name"
      :aria-label="name"
      :title="props.iconOnly ? name : undefined"
      :aria-disabled="blocked"
      data-slot="button"
      :class="b24ui.button({ class: props.b24ui?.button })"
      @click="copy"
    />
    <span
      role="status"
      aria-live="polite"
      aria-atomic="true"
      data-slot="status"
      :class="b24ui.status({ class: [props.b24ui?.status, (!feedback || feedback === 'copied') && 'sr-only'] })"
    >{{ feedback ? labels[feedback] : '' }}</span>
  </span>
</template>
