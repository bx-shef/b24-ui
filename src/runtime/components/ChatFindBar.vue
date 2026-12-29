<script lang="ts">
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/chat-find-bar'
import type { ComponentConfig } from '../types/tv'

type ChatFindBar = ComponentConfig<typeof theme, AppConfig, 'chatFindBar'>

export interface ChatFindBarProps {
  /** The rendered conversation, excluding this toolbar. */
  target: HTMLElement | null
  /** Controlled visibility. Defaults to open when uncontrolled. */
  open?: boolean
  /** Focus destination on close. By default, the previously focused element. */
  returnFocus?: HTMLElement | null
  class?: any
  b24ui?: ChatFindBar['slots']
}
export interface ChatFindBarEmits {
  'update:open': [open: boolean]
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useAppConfig } from '#imports'
import { useComponentProps } from '../composables/useComponentProps'
import { useLocale } from '../composables/useLocale'
import { useIMEGuard } from '../composables/useIMEGuard'
import icons from '../dictionary/components'
import en from '../locale/en'
import { tv } from '../utils/tv'
import B24Input from './Input.vue'
import B24Button from './Button.vue'

const _props = withDefaults(defineProps<ChatFindBarProps>(), { open: undefined })
const props = useComponentProps('chatFindBar', _props)
const emit = defineEmits<ChatFindBarEmits>()
const appConfig = useAppConfig() as ChatFindBar['AppConfig']
// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv({ extend: theme, ...appConfig.b24ui?.chatFindBar })())
const { locale } = useLocale()
const labels = computed(() => locale.value.messages.chatFindBar ?? en.messages.chatFindBar!)
const visible = ref(true)
const opened = computed(() => props.open ?? visible.value)
const bar = useTemplateRef<HTMLElement>('bar')
const query = ref('')
const current = ref(0)
const total = ref(0)
const truncated = ref(false)
const preview = ref('')
const limit = 1000
const ranges: Range[] = []
let previous: HTMLElement | null = null
let registry: HighlightRegistry | undefined
let active: Range | undefined

// Shared highlight names allow static CSS. Only remove ranges owned by this instance.
function remove(name: string, items: Range[]) {
  const layer = registry?.get(name)
  if (!layer) return
  for (const item of items) layer.delete(item)
  if (!layer.size) registry?.delete(name)
}

function paint(name: string, items: Range[], priority: number) {
  if (!registry || !items.length) return
  let layer = registry.get(name)
  if (!layer) {
    layer = new Highlight()
    layer.priority = priority
    registry.set(name, layer)
  }
  for (const item of items) layer.add(item)
}

function clear() {
  if (active) remove('b24-chat-current', [active])
  remove('b24-chat-match', ranges)
  ranges.length = 0
  active = undefined
  current.value = 0
  total.value = 0
  truncated.value = false
  preview.value = ''
}

function select(index: number, scroll: boolean) {
  if (!ranges.length) return
  if (active) remove('b24-chat-current', [active])
  current.value = (index + ranges.length) % ranges.length
  active = ranges[current.value]!
  paint('b24-chat-current', [active], 1)
  if (!registry) {
    const text = active.startContainer.textContent ?? ''
    preview.value = text.slice(Math.max(0, active.startOffset - 24), active.endOffset + 24)
  }
  if (scroll) active.startContainer.parentElement?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
}

function collect(reset: boolean) {
  const target = props.target
  const needle = query.value.trim()
  const index = reset ? 0 : current.value
  clear()
  if (!opened.value || !needle || !(target instanceof HTMLElement)) return

  // Match on the original string so case folding never invalidates DOM offsets.
  const pattern = new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu')
  const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement?.closest('script, style, template, noscript, button, textarea, [hidden], [aria-hidden="true"], [data-find-ignore]')) continue
    for (const match of (node.textContent ?? '').matchAll(pattern)) {
      if (ranges.length === limit) {
        truncated.value = true
        break
      }
      const range = document.createRange()
      range.setStart(node, match.index)
      range.setEnd(node, match.index + match[0].length)
      ranges.push(range)
    }
    if (truncated.value) break
  }
  total.value = ranges.length
  paint('b24-chat-match', ranges, 0)
  select(Math.min(index, total.value - 1), reset)
}

function restore() {
  const destination = props.returnFocus ?? previous
  previous = null
  if (destination instanceof HTMLElement && destination.isConnected) destination.focus({ preventScroll: true })
}

onMounted(() => {
  watch(opened, (show) => {
    if (show) {
      registry = typeof Highlight === 'function' && typeof CSS !== 'undefined' ? CSS.highlights : undefined
      previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
      bar.value?.querySelector('input')?.focus()
    } else {
      query.value = ''
      restore()
    }
  }, { immediate: true, flush: 'post' })

  watch([opened, () => props.target, query], ([show, target, value], _, cleanup) => {
    clear()
    if (!show || !value.trim() || !(target instanceof HTMLElement) || target.contains(bar.value)) return
    collect(true)
    // Coalesce chunks without starving a continuous stream or scrolling on every update.
    let timer: ReturnType<typeof setTimeout> | undefined
    const observer = new MutationObserver(() => {
      timer ??= setTimeout(() => {
        timer = undefined
        collect(false)
      }, 100)
    })
    observer.observe(target, { subtree: true, characterData: true, childList: true, attributes: true, attributeFilter: ['hidden', 'aria-hidden', 'data-find-ignore'] })
    cleanup(() => {
      observer.disconnect()
      clearTimeout(timer)
    })
  }, { immediate: true, flush: 'post' })
})
onBeforeUnmount(() => {
  if (bar.value?.contains(document.activeElement)) restore()
  clear()
})

function close() {
  visible.value = false
  emit('update:open', false)
}

const { onKeydown: onEnter, onCompositionEnd } = useIMEGuard((event) => {
  event.stopPropagation()
  select(current.value + (event.shiftKey ? -1 : 1), true)
})

function onEscape(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) return
  event.preventDefault()
  event.stopPropagation()
  close()
}
</script>

<template>
  <div
    v-if="opened"
    ref="bar"
    data-slot="root"
    role="search"
    :aria-label="labels.search"
    :class="b24ui.root({ class: [props.b24ui?.root, props.class] })"
    @keydown.esc="onEscape"
  >
    <B24Input
      v-model="query"
      :icon="icons.search"
      :placeholder="labels.search"
      :aria-label="labels.search"
      :class="b24ui.field({ class: props.b24ui?.field })"
      :b24ui="{ base: 'min-h-11' }"
      autocomplete="off"
      maxlength="256"
      @keydown.enter="onEnter"
      @compositionend="onCompositionEnd"
    />
    <span role="status" data-slot="count" :class="b24ui.count({ class: props.b24ui?.count })">
      <bdi v-if="total" dir="ltr">{{ current + 1 }}/{{ total }}{{ truncated ? '+' : '' }}</bdi>
      <template v-else-if="query.trim()">{{ labels.noMatches }}</template>
    </span>
    <B24Button
      type="button"
      color="air-tertiary-no-accent"
      :icon="icons.chevronUp"
      :aria-label="labels.previous"
      :disabled="!total"
      :class="b24ui.button({ class: props.b24ui?.button })"
      @click="select(current - 1, true)"
    />
    <B24Button
      type="button"
      color="air-tertiary-no-accent"
      :icon="icons.chevronDown"
      :aria-label="labels.next"
      :disabled="!total"
      :class="b24ui.button({ class: props.b24ui?.button })"
      @click="select(current + 1, true)"
    />
    <B24Button
      type="button"
      color="air-tertiary-no-accent"
      :icon="icons.close"
      :aria-label="labels.close"
      :class="b24ui.button({ class: props.b24ui?.button })"
      @click="close"
    />
    <span v-if="preview" data-slot="preview" :class="b24ui.preview({ class: props.b24ui?.preview })">{{ preview }}</span>
  </div>
</template>

<style>
::highlight(b24-chat-match) {
  background-color: Mark;
  color: MarkText;
}
::highlight(b24-chat-current) {
  background-color: Highlight;
  color: HighlightText;
}
</style>
