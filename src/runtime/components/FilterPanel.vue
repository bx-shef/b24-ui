<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { createReusableTemplate, useMediaQuery } from '@vueuse/core'
import type { FieldKey, FieldSchema, FilterCondition, FilterOperator, FilterPreset, FilterSnapshot } from '../types/filter'
import { useFilterPanel } from '../composables/useFilterPanel'
import icons from '../dictionary/components'
import B24Button from './Button.vue'
import B24Input from './Input.vue'
import B24Modal from './Modal.vue'
import B24Popover from './Popover.vue'
import FilterTrigger from './FilterTrigger.vue'

const props = withDefaults(defineProps<{
  modelValue: FilterSnapshot
  defaults: FilterSnapshot
  fields: FieldSchema[]
  inlinePreset?: boolean
  /** Pause after typing in milliseconds (500 by default). Set false for manual search. */
  searchDelay?: number | false
  searchField?: FieldKey
  searchOperator?: FilterOperator
  /** Validate schema-declared operations outside the built-in editor registry. */
  validateCustomCondition?: (field: FieldSchema, condition: FilterCondition) => boolean
  presets?: FilterPreset[]
  persistedPreset?: FilterPreset
  disabled?: boolean
  loading?: boolean
  error?: string
}>(), { searchDelay: 500 })
const emit = defineEmits<{
  'apply': [snapshot: FilterSnapshot, pageIndex: 0]
  'cancel': []
  'update:visibleFields': [keys: FieldKey[]]
  'show': []
  'blur': [reason: 'cancel' | 'apply' | 'clear' | 'external']
  'search-input': [text: string]
  'before-apply': [snapshot: FilterSnapshot, action: 'apply' | 'clear']
  'clear': [snapshot: FilterSnapshot]
  'preset-select': [id: string]
}>()
const panel = useFilterPanel(props, snapshot => emit('apply', snapshot, 0), keys => emit('update:visibleFields', keys), {
  beforeApply: (snapshot, action) => emit('before-apply', snapshot, action),
  blur: reason => emit('blur', reason),
  searchInput: text => emit('search-input', text),
  clear: snapshot => emit('clear', snapshot),
  presetSelect: id => emit('preset-select', id)
})
defineExpose({
  getValues: panel.getValues,
  setValues: panel.setValues,
  apply: panel.apply,
  reset: panel.reset,
  setPreset: panel.setPreset,
  extendFilter: panel.extendFilter,
  open: () => toggle(true),
  close: () => toggle(false)
})
const { open, draft, visibleFields, search, available, invalid, errors, generation } = panel
const incompletePeriod = computed(() => Object.values(errors.value).includes('Выберите период'))
const narrow = useMediaQuery('(max-width: 699px)')
const trigger = ref<{ focus: () => void }>()
function restoreFocus(event: Event) {
  event.preventDefault()
  if (!open.value) trigger.value?.focus()
}
const anchor = ref<HTMLElement>()
const [DefineBody, Body] = createReusableTemplate()
const [DefineActions, Actions] = createReusableTemplate()
const rows = computed(() => visibleFields.value.flatMap(key => available.value.filter(f => f.key === key)))
function toggle(value: boolean) {
  if (value) {
    if (open.value || props.disabled || props.loading) return
    open.value = true
    emit('show')
  } else if (open.value) {
    panel.cancel()
    emit('cancel')
  }
}
function outside(event: CustomEvent<{ originalEvent: Event }>) {
  if (anchor.value?.contains(event.detail.originalEvent.target as Node)) event.preventDefault()
}
const popoverContent = {
  'align': 'start' as const,
  'sideOffset': 4,
  'onCloseAutoFocus': restoreFocus,
  'onInteractOutside': outside,
  'aria-label': 'Фильтр'
}
function hide(key: FieldKey) {
  if (props.fields.some(field => field.key === key && field.required)) return
  panel.setFields(visibleFields.value.filter(k => k !== key))
}
const motion = ref<{ from: number, to: number, offset: number, height: number, gap: number }>()
let active: { handle: HTMLElement, list: HTMLElement, pointer: number, origin: number, y: number, frame: number } | undefined
function reorder(key: FieldKey, destination?: FieldKey) {
  if (!destination || props.disabled || props.loading) return
  const from = visibleFields.value.indexOf(key)
  const to = visibleFields.value.indexOf(destination)
  if (from >= 0 && to >= 0 && from !== to) panel.move(from, to - from)
}
function startDrag(event: PointerEvent, from: number) {
  if (!event.isPrimary || event.button !== 0 || active) return
  const handle = event.currentTarget as HTMLElement
  const row = handle.parentElement!
  const list = row.parentElement!
  const bounds = row.getBoundingClientRect()
  handle.setPointerCapture(event.pointerId)
  active = { handle, list, pointer: event.pointerId, origin: event.clientY - bounds.top, y: event.clientY, frame: 0 }
  motion.value = { from, to: from, offset: 0, height: row.offsetHeight, gap: row.offsetTop }
}
function drag(event: PointerEvent) {
  if (!active || active.pointer !== event.pointerId) return
  active.y = event.clientY
  if (!active.frame) active.frame = requestAnimationFrame(positionRow)
}
function positionRow() {
  const m = motion.value
  if (!active || !m) return
  const { list, y, origin } = active
  active.frame = 0
  const bounds = list.getBoundingClientRect()
  const speed = Math.min(14, Math.max(-14, (y - Math.max(bounds.top + 32, Math.min(y, bounds.bottom - 32))) / 2))
  const before = list.scrollTop
  if (speed) list.scrollTop += speed
  if (before !== list.scrollTop) active.frame = requestAnimationFrame(positionRow)
  // Layout offsets exclude transforms, so moving neighbours never change the hit test.
  const fields = Array.from(list.querySelectorAll<HTMLElement>(':scope > [data-field-key]'))
  const row = fields[m.from]
  if (!row) return stopDrag()
  const top = y - bounds.top + list.scrollTop - origin
  const first = fields[0]!.offsetTop
  const last = fields.at(-1)!
  const next = Math.max(first, Math.min(top, last.offsetTop + last.offsetHeight - m.height))
  m.offset = next - row.offsetTop
  m.to = m.from
  for (const [index, field] of fields.entries()) {
    const middle = field.offsetTop + field.offsetHeight / 2
    if (index < m.from && next < middle) m.to = Math.min(m.to, index)
    if (index > m.from && next + m.height > middle) m.to = index
  }
  const destination = fields[m.to]!
  m.gap = destination.offsetTop + (m.to > m.from ? destination.offsetHeight - m.height : 0)
}
function shift(index: number) {
  const m = motion.value
  if (!m) return
  if (index === m.from) return m.offset
  if (index > m.from && index <= m.to) return -m.height
  if (index < m.from && index >= m.to) return m.height
  return 0
}
function stopDrag(apply = false, event?: PointerEvent) {
  if (!active || (event && active.pointer !== event.pointerId)) return
  if (apply && event) {
    active.y = event.clientY
    cancelAnimationFrame(active.frame)
    positionRow()
    if (!active) return
  }
  const { frame, handle, pointer } = active
  const m = motion.value
  active = undefined
  motion.value = undefined
  cancelAnimationFrame(frame)
  if (handle.hasPointerCapture(pointer)) handle.releasePointerCapture(pointer)
  if (apply && m) reorder(rows.value[m.from]!.key, rows.value[m.to]?.key)
}
watch([open, generation, narrow], () => stopDrag())
onBeforeUnmount(() => stopDrag())
</script>

<template>
  <div ref="anchor" class="flex min-w-0 flex-1">
    <FilterTrigger
      ref="trigger"
      :search="search"
      :open="open"
      :summary="modelValue.summary"
      :disabled="disabled"
      :loading="loading"
      @update:search="panel.inputSearch"
      @update:open="toggle"
      @clear="panel.clear"
      @remove="panel.remove"
      @remove-group="panel.remove"
      @submit="panel.apply"
    />
  </div>
  <DefineBody>
    <div
      :key="generation"
      class="grid min-w-0"
      :class="[
        narrow ? 'gap-4' : 'max-h-[min(710px,var(--reka-popover-content-available-height))] w-[min(780px,calc(100vw-2rem))] grid-rows-[minmax(0,1fr)_auto] overflow-hidden rounded-(--ui-border-radius-xl)',
        !narrow && $slots.presets && 'grid-cols-[min(33%,256px)_minmax(0,1fr)]'
      ]"
    >
      <B24Input
        v-if="narrow"
        :model-value="search"
        class="w-full"
        placeholder="Поиск"
        aria-label="Поиск"
        :disabled="disabled || loading"
        @update:model-value="panel.inputSearch(String($event))"
        @keydown.enter.prevent="!$event.isComposing && panel.apply()"
      >
        <template #trailing>
          <B24Button
            :icon="icons.search"
            size="sm"
            aria-label="Искать"
            color="air-tertiary-no-accent"
            :disabled="disabled || loading"
            @click="panel.apply"
          />
        </template>
      </B24Input>
      <div
        v-if="$slots.presets"
        class="min-w-0 bg-(--ui-color-bg-content-secondary) p-4"
        :class="narrow ? 'rounded-(--ui-border-radius-md)' : 'row-span-2 overflow-y-auto overscroll-contain border-e border-(--ui-color-divider-default) ps-6'"
      >
        <slot
          name="presets"
          :draft="draft"
          :select="panel.select"
          :replace="panel.replace"
          :invalid="invalid"
          :detach-preset="panel.detachPreset"
          :persisted-preset="persistedPreset"
        />
      </div>
      <div class="relative min-w-0" :data-sorting="motion ? true : undefined" :class="!narrow && 'overflow-x-hidden overflow-y-auto overscroll-contain pt-5 pb-2'">
        <div
          v-if="motion"
          aria-hidden="true"
          class="absolute inset-x-1 rounded-md border border-dashed border-blue-400 bg-blue-400/10 pointer-events-none"
          :style="{ top: motion.gap + 'px', height: motion.height + 'px' }"
        />
        <div
          v-for="(field, index) in rows"
          :key="field.key"
          class="relative px-6 pt-0.5 pb-3.5 min-w-0 hover:bg-(--ui-color-bg-content-secondary) [&>fieldset>legend]:sr-only"
          :data-field-key="field.key"
          :data-moving="motion?.from === index || undefined"
          :style="motion ? { transform: 'translateY(' + shift(index) + 'px)' } : undefined"
          :class="{ 'filter-field-desktop': !narrow }"
        >
          <button
            type="button"
            class="filter-field-tools absolute start-0 top-[22px] bottom-3.5 w-6 touch-none cursor-grab active:cursor-grabbing text-description"
            :aria-label="'Переместить ' + field.title"
            :disabled="disabled || loading || rows.length < 2"
            @pointerdown="startDrag($event, index)"
            @pointermove="drag"
            @pointerup="stopDrag(true, $event)"
            @lostpointercapture="stopDrag(false, $event)"
            @pointercancel="stopDrag(false, $event)"
            @keydown.esc.stop="stopDrag()"
            @keydown.up.prevent="reorder(field.key, rows[index - 1]?.key)"
            @keydown.down.prevent="reorder(field.key, rows[index + 1]?.key)"
          >
            <svg class="mx-auto" width="10" height="16" aria-hidden="true" fill="currentColor">
              <circle v-for="n in 6" :key="n" :cx="n % 2 ? 2.5 : 7.5" :cy="3 + Math.floor((n - 1) / 2) * 5" r="1.25" />
            </svg>
          </button>
          <div class="mb-1 flex items-center gap-1">
            <span class="min-w-0 flex-1 truncate text-xs text-description" :title="field.title">{{ field.title }}</span>
            <div class="filter-field-tools absolute end-0 top-[22px] bottom-3.5 flex w-6 items-center justify-center">
              <B24Button
                class="size-6! min-w-0! p-0!"
                :icon="icons.close"
                size="sm"
                color="air-tertiary-no-accent"
                :disabled="field.required"
                :aria-label="'Скрыть ' + field.title"
                @click="hide(field.key)"
              />
            </div>
          </div>
          <slot
            name="field"
            :field="field"
            :condition="panel.condition(field.key)"
            :update="(value?: FilterCondition) => panel.update(field.key, value)"
            :invalid="(reason?: string) => errors[field.key] = reason"
          />
        </div>
        <div class="flex min-w-0 flex-wrap items-center gap-1 px-6">
          <slot name="catalog" :visible-fields="visibleFields" :set-fields="panel.setFields" />
          <button
            type="button"
            class="cursor-pointer rounded-sm text-xs font-medium text-description underline decoration-dashed underline-offset-4 hover:text-(--ui-color-accent-main-primary-alt-2) hover:decoration-solid focus-visible:text-(--ui-color-accent-main-primary-alt-2) focus-visible:decoration-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ui-color-design-outline-focused-stroke)"
            @click="panel.restoreFields"
          >
            Вернуть поля по умолчанию
          </button>
        </div>
        <p v-if="(invalid && !incompletePeriod) || error" role="alert">{{ error || 'Проверьте условия и доступность полей' }}</p>
      </div>
      <Actions v-if="!narrow" />
    </div>
  </DefineBody>
  <DefineActions>
    <div class="flex w-full flex-wrap justify-center gap-2" :class="!narrow && 'px-6 py-4'">
      <B24Button
        label="Найти"
        :title="incompletePeriod ? 'Выберите период' : undefined"
        :icon="icons.search"
        size="lg"
        color="air-primary"
        :disabled="disabled || invalid || !!error"
        :loading="loading"
        @click="panel.apply"
      />
      <B24Button
        label="Сбросить"
        size="lg"
        color="air-tertiary-no-accent"
        :disabled="disabled || loading || !!error"
        @click="panel.clear"
      />
    </div>
  </DefineActions>
  <B24Modal v-if="narrow" title="Фильтр" :content="{ onCloseAutoFocus: restoreFocus }" :open="open" @update:open="toggle">
    <template #body>
      <Body />
    </template>
    <template #footer>
      <Actions />
    </template>
  </B24Modal>
  <B24Popover
    v-else
    :reference="anchor"
    :open="open"
    :content="popoverContent"
    @update:open="toggle"
  >
    <template #content>
      <Body />
    </template>
  </B24Popover>
</template>

<style scoped>
[data-sorting] { user-select: none; cursor: grabbing; overflow-anchor: none; }
[data-moving] {
  z-index: 2;
  background: var(--ui-color-bg-content-primary-layer, Canvas) !important;
  border-radius: 8px;
  box-shadow: inset 0 0 0 1px #88bfff, 0 5px 14px #14365733;
}
[data-moving] .filter-field-tools { opacity: 1 !important; }
@media (prefers-reduced-motion: no-preference) {
  [data-sorting] [data-field-key]:not([data-moving]) { transition: transform 130ms ease-out; }
}

/* Keep the controls in the tab order and reserve their space even when hidden. */
@media (hover: hover) and (pointer: fine) and (not (any-pointer: coarse)) {
  .filter-field-desktop:not(:hover, :focus-within) .filter-field-tools {
    opacity: 0;
  }
}
</style>
