<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/filter-panel'
import type { FieldKey, FieldSchema, FilterCondition, FilterOperator, FilterPreset, FilterSnapshot } from '../types/filter'
import type { ComponentConfig } from '../types/tv'

type FilterPanel = ComponentConfig<typeof theme, AppConfig, 'filterPanel'>

export interface FilterPanelProps {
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
  /** Show the independent text search. @defaultValue true */
  searchable?: boolean
  /** Retain a removable text chip when the search input is disabled. @defaultValue false */
  preserveSearchOnDisable?: boolean
  class?: string
  b24ui?: FilterPanel['slots']
}

export interface FilterPanelEmits {
  'apply': [snapshot: FilterSnapshot, pageIndex: 0]
  'cancel': []
  'update:visibleFields': [keys: FieldKey[]]
  'show': []
  'blur': [reason: 'cancel' | 'apply' | 'clear' | 'external']
  'search-input': [text: string]
  'before-apply': [snapshot: FilterSnapshot, action: 'apply' | 'clear']
  'clear': [snapshot: FilterSnapshot]
  'preset-select': [id: string]
}

export interface FilterPanelSlots {
  presets?(props: {
    b24ui: FilterPanel['b24ui']
    draft: FilterSnapshot
    select: (preset: FilterPreset) => void
    replace: (snapshot: FilterSnapshot) => void
    invalid: boolean
    detachPreset: () => void
    persistedPreset?: FilterPreset
  }): VNode[]
  field?(props: {
    b24ui: FilterPanel['b24ui']
    field: FieldSchema
    condition?: FilterCondition
    update: (value?: FilterCondition) => void
    invalid: (reason?: string) => void
  }): VNode[]
  catalog?(props: {
    b24ui: FilterPanel['b24ui']
    visibleFields: FieldKey[]
    setFields: (keys: FieldKey[]) => void
  }): VNode[]
}
</script>

<script setup lang="ts">
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { tv } from '../utils/tv'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { createReusableTemplate, useElementSize, useMediaQuery } from '@vueuse/core'
import { useFilterPanel } from '../composables/useFilterPanel'
import { useThemeIcons } from '../composables/useThemeIcons'
import B24Button from './Button.vue'
import B24Input from './Input.vue'
import B24Modal from './Modal.vue'
import B24Popover from './Popover.vue'
import FilterTrigger from './FilterTrigger.vue'

const icons = useThemeIcons()

const _props = withDefaults(defineProps<FilterPanelProps>(), { searchable: true, searchDelay: 500 })
const props = useComponentProps('filterPanel', _props, theme)
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as FilterPanel['AppConfig']
const slots = defineSlots<FilterPanelSlots>()
const emit = defineEmits<FilterPanelEmits>()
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
  close: () => open.value ? toggle(false) : panel.cancel()
})
const { open, draft, visibleFields, search, available, invalid, errors, generation } = panel
const incompletePeriod = computed(() => Object.values(errors.value).includes('Выберите период'))
const narrow = useMediaQuery('(max-width: 699px)')
const ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.filterPanel)({ narrow: narrow.value, sidebar: !narrow.value && !!slots.presets }))
const trigger = ref<{ focus: () => void }>()
function restoreFocus(event: Event) {
  event.preventDefault()
  if (!open.value) trigger.value?.focus()
}
const anchor = ref<HTMLElement>()
const { width } = useElementSize(anchor)
// The compact trigger shows only a badge. Keep each applied constraint reachable,
// including expressions that have no corresponding single-field editor.
const extraTokens = computed(() => {
  const tokens = panel.summary.value.tokens
  return tokens.filter((token, index) => narrow.value || width.value <= 350 || index >= 2
    || (token.kind === 'condition' && !token.field))
})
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
  <div ref="anchor" data-slot="root" :class="ui.root({ class: [props.class, props.b24ui?.root] })">
    <FilterTrigger
      ref="trigger"
      data-slot="trigger"
      :search="search"
      :open="open"
      :summary="panel.summary.value"
      :searchable="props.searchable"
      :disabled="props.disabled"
      :loading="props.loading"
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
      data-slot="body"
      :class="ui.body({ class: props.b24ui?.body })"
    >
      <B24Input
        v-if="narrow && props.searchable"
        :model-value="search"
        data-slot="search"
        :class="ui.search({ class: props.b24ui?.search })"
        placeholder="Поиск"
        aria-label="Поиск"
        :disabled="props.disabled || props.loading"
        @update:model-value="panel.inputSearch(String($event))"
        @keydown.enter.prevent="!$event.repeat && !$event.isComposing && panel.apply()"
      >
        <template #trailing>
          <B24Button
            data-slot="submitSearch"
            :icon="icons.search"
            size="sm"
            aria-label="Искать"
            color="air-tertiary-no-accent"
            :disabled="props.disabled || props.loading"
            @click="panel.apply"
          />
        </template>
      </B24Input>
      <div
        v-if="$slots.presets"
        data-slot="presets"
        :class="ui.presets({ class: props.b24ui?.presets })"
      >
        <slot
          name="presets"
          :b24ui="ui"
          :draft="draft"
          :select="panel.select"
          :replace="panel.replace"
          :invalid="invalid"
          :detach-preset="panel.detachPreset"
          :persisted-preset="props.persistedPreset"
        />
      </div>
      <div data-slot="fields" :class="ui.fields({ class: props.b24ui?.fields })" :data-sorting="motion ? true : undefined">
        <div v-if="extraTokens.length" data-slot="extraTokens" role="group" aria-label="Применённые условия" :class="ui.catalog({ class: props.b24ui?.catalog })">
          <B24Button
            v-for="token in extraTokens"
            :key="token.id"
            data-slot="removeToken"
            color="air-secondary"
            size="sm"
            :aria-label="'Снять условие ' + token.label"
            :trailing-icon="icons.close"
            :disabled="props.disabled || props.loading || !!props.error"
            @click="panel.remove(token)"
          >
            <span data-slot="tokenLabel" class="min-w-0 whitespace-normal wrap-anywhere">{{ token.label }}</span>
          </B24Button>
        </div>
        <div
          v-if="motion"
          aria-hidden="true"
          data-slot="dropTarget"
          :class="ui.dropTarget({ class: props.b24ui?.dropTarget })"
          :style="{ top: motion.gap + 'px', height: motion.height + 'px' }"
        />
        <div
          v-for="(field, index) in rows"
          :key="field.key"
          data-slot="row"
          :data-desktop="!narrow || undefined"
          :class="ui.row({ class: props.b24ui?.row })"
          :data-field-key="field.key"
          :data-moving="motion?.from === index || undefined"
          :style="motion ? { transform: 'translateY(' + shift(index) + 'px)' } : undefined"
        >
          <button
            type="button"
            data-slot="handle"
            :class="ui.handle({ class: props.b24ui?.handle })"
            :aria-label="'Переместить ' + field.title"
            :disabled="props.disabled || props.loading || rows.length < 2"
            @pointerdown="startDrag($event, index)"
            @pointermove="drag"
            @pointerup="stopDrag(true, $event)"
            @lostpointercapture="stopDrag(false, $event)"
            @pointercancel="stopDrag(false, $event)"
            @keydown.esc.stop="stopDrag()"
            @keydown.up.prevent="reorder(field.key, rows[index - 1]?.key)"
            @keydown.down.prevent="reorder(field.key, rows[index + 1]?.key)"
          >
            <svg
              data-slot="grip"
              :class="ui.grip({ class: props.b24ui?.grip })"
              width="10"
              height="16"
              aria-hidden="true"
              fill="currentColor"
            >
              <circle
                v-for="n in 6"
                :key="n"
                data-slot="dot"
                :cx="n % 2 ? 2.5 : 7.5"
                :cy="3 + Math.floor((n - 1) / 2) * 5"
                r="1.25"
              />
            </svg>
          </button>
          <div data-slot="heading" :class="ui.heading({ class: props.b24ui?.heading })">
            <span data-slot="label" :class="ui.label({ class: props.b24ui?.label })" :title="field.title">{{ field.title }}</span>
            <div data-slot="tools" :class="ui.tools({ class: props.b24ui?.tools })">
              <B24Button
                data-slot="hide"
                :class="ui.hide({ class: props.b24ui?.hide })"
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
            :b24ui="ui"
            :field="field"
            :condition="panel.condition(field.key)"
            :update="(value?: FilterCondition) => panel.update(field.key, value)"
            :invalid="(reason?: string) => errors[field.key] = reason"
          />
        </div>
        <div data-slot="catalog" :class="ui.catalog({ class: props.b24ui?.catalog })">
          <slot name="catalog" :b24ui="ui" :visible-fields="visibleFields" :set-fields="panel.setFields" />
          <B24Button
            data-slot="restoreFields"
            type="button"
            label="Вернуть поля по умолчанию"
            color="air-tertiary-no-accent"
            size="sm"
            @click="panel.restoreFields"
          />
        </div>
        <p v-if="(invalid && !incompletePeriod) || props.error" data-slot="error" :class="ui.error({ class: props.b24ui?.error })" role="alert">{{ props.error || 'Проверьте условия и доступность полей' }}</p>
      </div>
      <Actions v-if="!narrow" />
    </div>
  </DefineBody>
  <DefineActions>
    <div data-slot="actions" :class="ui.actions({ class: props.b24ui?.actions })">
      <B24Button
        data-slot="apply"
        :label="props.searchable ? 'Найти' : 'Применить'"
        :title="incompletePeriod ? 'Выберите период' : undefined"
        :icon="props.searchable ? icons.search : undefined"
        size="lg"
        color="air-primary"
        :disabled="props.disabled || invalid || !!props.error"
        :loading="props.loading"
        @click="panel.apply"
      />
      <B24Button
        data-slot="reset"
        label="Сбросить"
        size="lg"
        color="air-tertiary-no-accent"
        :disabled="props.disabled || props.loading || !!props.error"
        @click="panel.clear"
      />
    </div>
  </DefineActions>
  <B24Modal
    v-if="narrow"
    data-slot="modal"
    title="Фильтр"
    :content="{ onCloseAutoFocus: restoreFocus }"
    :open="open"
    @update:open="toggle"
  >
    <template #body>
      <Body />
    </template>
    <template #footer>
      <Actions />
    </template>
  </B24Modal>
  <B24Popover
    v-else
    data-slot="popover"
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
  box-shadow: inset 0 0 0 1px var(--ui-color-design-outline-focused-stroke), 0 5px 14px color-mix(in srgb, var(--ui-color-base-1) 20%, transparent);
}
[data-moving] :is([data-slot="handle"], [data-slot="tools"]) { opacity: 1 !important; }
@media (prefers-reduced-motion: no-preference) {
  [data-sorting] [data-field-key]:not([data-moving]) { transition: transform 130ms ease-out; }
}

/* Keep the controls in the tab order and reserve their space even when hidden. */
@media (hover: hover) and (pointer: fine) and (not (any-pointer: coarse)) {
  [data-desktop]:not(:hover, :focus-within) :is([data-slot="handle"], [data-slot="tools"]) {
    opacity: 0;
  }
}
</style>
