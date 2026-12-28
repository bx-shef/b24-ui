<script setup lang="ts">
import { computed, ref } from 'vue'
import { createReusableTemplate, useMediaQuery } from '@vueuse/core'
import type { FieldKey, FieldSchema, FilterCondition, FilterOperator, FilterPreset, FilterSnapshot } from '../types/filter'
import { useFilterPanel } from '../composables/useFilterPanel'
import icons from '../dictionary/components'
import B24Button from './Button.vue'
import B24Input from './Input.vue'
import B24Modal from './Modal.vue'
import B24Popover from './Popover.vue'
import FilterTrigger from './FilterTrigger.vue'

const props = defineProps<{
  modelValue: FilterSnapshot
  defaults: FilterSnapshot
  fields: FieldSchema[]
  searchField?: FieldKey
  searchOperator?: FilterOperator
  /** Validate schema-declared operations outside the built-in editor registry. */
  validateCustomCondition?: (field: FieldSchema, condition: FilterCondition) => boolean
  persistedPreset?: FilterPreset
  disabled?: boolean
  loading?: boolean
  error?: string
}>()
const emit = defineEmits<{ apply: [snapshot: FilterSnapshot, pageIndex: 0], cancel: [] }>()
const panel = useFilterPanel(props, snapshot => emit('apply', snapshot, 0))
const { open, draft, visibleFields, search, available, invalid, errors, generation } = panel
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
  if (value) open.value = true
  else if (open.value) {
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
const dragging = ref<FieldKey>()
const target = ref<FieldKey>()
function reorder(key: FieldKey, destination?: FieldKey) {
  if (!destination || props.disabled || props.loading) return
  const from = visibleFields.value.indexOf(key)
  const to = visibleFields.value.indexOf(destination)
  if (from >= 0 && to >= 0 && from !== to) panel.move(from, to - from)
}
function startDrag(event: PointerEvent, key: FieldKey) {
  if (!event.isPrimary || event.button !== 0 || dragging.value) return
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture(event.pointerId)
  dragging.value = key
  target.value = key
}
function drag(event: PointerEvent) {
  if (!dragging.value) return
  const handle = event.currentTarget as HTMLElement
  const list = handle.parentElement?.parentElement
  if (!list || !handle.hasPointerCapture(event.pointerId)) return
  const bounds = list.getBoundingClientRect()
  if (event.clientY < bounds.top + 30) list.scrollTop -= 14
  if (event.clientY > bounds.bottom - 30) list.scrollTop += 14
  const fields = Array.from(list.querySelectorAll<HTMLElement>(':scope > [data-field-key]'))
  const hit = fields.find(row => event.clientY <= row.getBoundingClientRect().bottom) ?? fields.at(-1)
  target.value = hit?.dataset.fieldKey as FieldKey | undefined
}
function stopDrag(apply = false) {
  if (apply && dragging.value) reorder(dragging.value, target.value)
  target.value = undefined
  dragging.value = undefined
}
</script>

<template>
  <div ref="anchor" class="flex min-w-0 flex-1">
    <FilterTrigger
      ref="trigger"
      v-model:search="search"
      :open="open"
      :summary="modelValue.summary"
      :disabled="disabled"
      :loading="loading"
      @update:open="toggle"
      @clear="panel.clear"
      @remove="panel.remove"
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
      <div class="min-w-0 space-y-[7px]" :class="!narrow && 'overflow-x-hidden overflow-y-auto overscroll-contain pt-6 pb-2'">
        <B24Input
          v-if="narrow"
          v-model="search"
          class="w-full"
          placeholder="Поиск"
          aria-label="Поиск"
          :icon="icons.search"
          @keydown.enter.prevent="!$event.isComposing && panel.apply()"
        />
        <div
          v-for="(field, index) in rows"
          :key="field.key"
          class="relative px-6 min-w-0 hover:bg-(--ui-color-bg-content-secondary) [&>fieldset>legend]:sr-only"
          :data-field-key="field.key"
          :data-moving="dragging === field.key || undefined"
          :data-drop="target === field.key && dragging !== target ? (visibleFields.indexOf(dragging!) < visibleFields.indexOf(field.key) ? 'after' : 'before') : undefined"
          :class="{ 'filter-field-desktop': !narrow }"
        >
          <button
            type="button"
            class="filter-field-tools absolute start-0 top-4 bottom-0 w-6 touch-none cursor-grab active:cursor-grabbing text-description"
            :aria-label="'Переместить ' + field.title"
            :disabled="disabled || loading || rows.length < 2"
            @pointerdown="startDrag($event, field.key)"
            @pointermove="drag"
            @pointerup="stopDrag(true)"
            @lostpointercapture="stopDrag()"
            @pointercancel="stopDrag()"
            @keydown.esc.stop="stopDrag()"
            @keydown.up.prevent="reorder(field.key, rows[index - 1]?.key)"
            @keydown.down.prevent="reorder(field.key, rows[index + 1]?.key)"
          >
            <svg class="mx-auto" width="10" height="16" aria-hidden="true" fill="currentColor">
              <circle v-for="n in 6" :key="n" :cx="n % 2 ? 2.5 : 7.5" :cy="3 + Math.floor((n - 1) / 2) * 5" r="1.25" />
            </svg>
          </button>
          <div class="flex items-center gap-1">
            <span class="min-w-0 flex-1 truncate text-xs text-description" :title="field.title">{{ field.title }}</span>
            <div class="filter-field-tools absolute end-0 top-4 bottom-0 flex w-6 items-center justify-center">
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
            class="text-xs font-medium text-description underline decoration-dashed underline-offset-4 hover:text-default"
            @click="panel.restoreFields"
          >
            Вернуть поля по умолчанию
          </button>
        </div>
        <p v-if="invalid || error" role="alert">{{ error || 'Проверьте условия и доступность полей' }}</p>
      </div>
      <Actions v-if="!narrow" />
    </div>
  </DefineBody>
  <DefineActions>
    <div class="flex w-full flex-wrap justify-center gap-2" :class="!narrow && 'px-6 py-4'">
      <B24Button
        label="Найти"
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
[data-moving] { opacity: 0.55; }
[data-drop="before"] { box-shadow: inset 0 2px #168cff; }
[data-drop="after"] { box-shadow: inset 0 -2px #168cff; }

/* Keep the controls in the tab order and reserve their space even when hidden. */
@media (hover: hover) and (pointer: fine) and (not (any-pointer: coarse)) {
  .filter-field-desktop:not(:hover, :focus-within) .filter-field-tools {
    opacity: 0;
  }
}
</style>
