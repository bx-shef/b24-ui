<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { ApplySummary, FilterToken } from '../types/filter'
import { builtInIcons } from '../dictionary/built-in-icons'
import icons from '../dictionary/components'
import B24Button from './Button.vue'
import B24Badge from './Badge.vue'
import B24Input from './Input.vue'

const props = withDefaults(defineProps<{
  open: boolean
  search: string
  summary: ApplySummary
  disabled?: boolean
  loading?: boolean
  label?: string
  clearLabel?: string
  removeLabel?: string
}>(), { label: 'Фильтр и поиск', clearLabel: 'Очистить фильтр', removeLabel: 'Удалить' })

const emit = defineEmits<{
  'update:open': [open: boolean]
  'update:search': [search: string]
  'remove': [token: FilterToken]
  'removeGroup': [tokens: FilterToken[]]
  'clear': []
  'submit': []
}>()
const root = ref<HTMLElement>()
const count = computed(() => props.summary.tokens.length)
const visible = computed(() => props.summary.tokens.slice(0, 2))
const remaining = computed(() => props.summary.tokens.slice(2))
const details = computed(() => remaining.value.map(token => token.label).join('\n'))
const busy = computed(() => props.disabled || props.loading)
function focus() {
  const compact = root.value?.querySelector<HTMLButtonElement>('[data-compact] button')
  const input = root.value?.querySelector('input')
  const button = root.value?.querySelector<HTMLButtonElement>('[data-search-button]')
  const target = compact?.getClientRects().length ? compact : input?.getClientRects().length ? input : button
  target?.focus({ preventScroll: true })
}
defineExpose({ focus })
watch(() => props.open, () => nextTick(focus))
function searchClick() {
  if (busy.value) return
  if (!props.open && !props.search) emit('update:open', true)
  else emit('submit')
}
function onKey(event: KeyboardEvent) {
  if (busy.value || event.isComposing) return
  if (event.key === 'Enter') {
    event.preventDefault()
    emit('submit')
  } else if (event.key === 'Escape' && props.open) {
    event.stopPropagation()
    emit('update:open', false)
  }
}
</script>

<template>
  <div ref="root" class="filter-trigger min-w-0 flex-1" :aria-busy="loading" @keydown.esc="onKey">
    <div v-if="!open" data-compact class="relative w-fit" :class="{ 'pt-1': count }">
      <B24Button
        :icon="builtInIcons.filterFunnel"
        size="md"
        :b24ui="{ leadingIcon: 'size-6' }"
        color="air-secondary-no-accent"
        :aria-label="label + ' (' + count + ')'"
        aria-haspopup="dialog"
        :aria-expanded="false"
        :disabled="busy"
        :loading="loading"
        @click="emit('update:open', true)"
      />
      <B24Badge
        v-if="count"
        size="xss"
        class="pointer-events-none absolute -end-1 top-0 h-4 min-w-4 justify-center rounded-full px-1 text-[11px] font-semibold"
        :b24ui="{ wrapper: 'h-4' }"
        aria-hidden="true"
        :label="count > 99 ? '99+' : count"
      />
    </div>
    <div
      data-full
      :data-open="open"
      :data-typing="!!search"
      class="style-blurred-bg-input flex min-h-[34px] min-w-0 flex-nowrap items-center gap-1 rounded-(--ui-border-radius-md) px-1 ring ring-inset ring-(--ui-color-design-outline-stroke) focus-within:ring-2 focus-within:ring-(--ui-color-design-outline-focused-stroke)"
      @click.self="!busy && emit('update:open', true)"
    >
      <B24Button
        v-for="token in visible"
        :key="token.id"
        data-token
        class="my-0.5 max-w-full min-w-0 shrink!"
        size="sm"
        color="air-secondary"
        :title="token.label"
        :aria-label="removeLabel + ' ' + token.label"
        :trailing-icon="icons.close"
        :disabled="busy"
        @click="emit('remove', token); nextTick(focus)"
      >
        <span class="truncate">{{ token.label }}</span>
      </B24Button>
      <div v-if="remaining.length" data-overflow class="flex shrink-0 items-center gap-0">
        <B24Button
          size="sm"
          color="air-secondary"
          class="rounded-e-none pe-1"
          :title="details"
          :label="'и ещё ' + remaining.length"
          aria-haspopup="dialog"
          :aria-expanded="open"
          :disabled="busy"
          @click="emit('update:open', true)"
        />
        <B24Button
          size="sm"
          color="air-secondary"
          class="rounded-s-none px-1"
          :icon="icons.close"
          :aria-label="removeLabel + ' остальные условия (' + remaining.length + ')'"
          :disabled="busy"
          @click="emit('removeGroup', remaining); nextTick(focus)"
        />
      </div>
      <div data-entry class="min-w-0 flex-1" @click.self="!busy && emit('update:open', true)">
        <B24Input
          class="w-full min-w-0"
          no-border
          :model-value="search"
          :placeholder="remaining.length && label === 'Фильтр и поиск' ? 'Поиск' : label"
          :aria-label="label"
          aria-haspopup="dialog"
          :aria-expanded="open"
          :disabled="busy"
          @click="emit('update:open', true)"
          @keydown.enter="onKey"
          @keydown.down.prevent="emit('update:open', true)"
          @update:model-value="emit('update:search', String($event))"
        />
      </div>
      <B24Button
        data-search-button
        :icon="icons.search"
        size="sm"
        class="size-6! shrink-0 enabled:cursor-pointer"
        :aria-label="open || search ? 'Искать' : label"
        color="air-tertiary-no-accent"
        :loading="loading"
        :disabled="busy"
        @click="searchClick"
      />
      <B24Button
        v-if="count || search"
        data-clear-button
        :icon="icons.close"
        size="sm"
        class="-ms-1 size-6! shrink-0"
        :aria-label="clearLabel"
        color="air-tertiary-no-accent"
        :disabled="busy"
        @click="emit('clear'); nextTick(focus)"
      />
    </div>
  </div>
</template>

<style scoped>
.filter-trigger {
  container: filter-search / inline-size;
}
[data-full] {
  max-width: 448px;
}
[data-full][data-open="true"] {
  max-width: 748px;
}
@media (prefers-reduced-motion: no-preference) {
  [data-full] {
    transition: max-width 180ms ease-out;
  }
}
[data-compact] {
  display: none;
}
[data-entry] {
  container: search-entry / inline-size;
}
[data-full]:is([data-open="true"], [data-typing="true"]) [data-entry] {
  min-width: min(28cqw, 9rem);
}
@container search-entry (width < 112px) {
  [data-full][data-open="false"][data-typing="false"] [data-entry] > * {
    display: none;
  }
}
@container filter-search (max-width: 350px) {
  [data-token], [data-overflow] {
    display: none;
  }
  [data-compact] {
    display: block;
  }
  [data-full][data-open="false"] {
    display: none;
  }
}
@container filter-search (max-width: 140px) {
  [data-search-button], [data-clear-button] {
    display: none;
  }
  [data-entry] :deep(input) {
    padding-inline: 2px;
  }
  [data-entry] :deep(input::placeholder) {
    color: transparent;
  }
}
</style>
