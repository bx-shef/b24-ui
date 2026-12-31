<script lang="ts">
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/filter-trigger'
import type { ApplySummary, FilterToken } from '../types/filter'
import type { ComponentConfig } from '../types/tv'

type FilterTrigger = ComponentConfig<typeof theme, AppConfig, 'filterTrigger'>

export interface FilterTriggerProps {
  open: boolean
  search: string
  summary: ApplySummary
  disabled?: boolean
  loading?: boolean
  label?: string
  clearLabel?: string
  removeLabel?: string
  /** Show the independent text search. @defaultValue true */
  searchable?: boolean
  class?: string
  b24ui?: FilterTrigger['slots']
}

export interface FilterTriggerEmits {
  'update:open': [open: boolean]
  'update:search': [search: string]
  'remove': [token: FilterToken]
  'removeGroup': [tokens: FilterToken[]]
  'clear': []
  'submit': []
}
</script>

<script setup lang="ts">
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { tv } from '../utils/tv'
import { computed, nextTick, ref, watch } from 'vue'
import { builtInIcons } from '../dictionary/built-in-icons'
import { useThemeIcons } from '../composables/useThemeIcons'
import B24Button from './Button.vue'
import B24Badge from './Badge.vue'
import B24Input from './Input.vue'

const icons = useThemeIcons()

const _props = withDefaults(defineProps<FilterTriggerProps>(), { searchable: true, label: 'Фильтр и поиск', clearLabel: 'Очистить фильтр', removeLabel: 'Удалить' })
const props = useComponentProps('filterTrigger', _props, theme)
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as FilterTrigger['AppConfig']
const emit = defineEmits<FilterTriggerEmits>()
const root = ref<HTMLElement>()
const count = computed(() => props.summary.tokens.length)
const ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.filterTrigger)({ counted: count.value > 0, labelled: !props.searchable && !count.value }))
const visible = computed(() => props.summary.tokens.slice(0, 2))
const remaining = computed(() => props.summary.tokens.slice(2))
const details = computed(() => remaining.value.map(token => token.label).join('\n'))
const busy = computed(() => props.disabled || props.loading)
const caption = computed(() => !props.searchable && props.label === 'Фильтр и поиск' ? 'Фильтр' : props.label)
function focus() {
  const compact = root.value?.querySelector<HTMLButtonElement>('[data-compact] button')
  const input = root.value?.querySelector('input')
  const button = root.value?.querySelector<HTMLButtonElement>('[data-search-button]')
  const target = compact?.getClientRects().length ? compact : input?.getClientRects().length ? input : button
  target?.focus({ preventScroll: true })
}
defineExpose({ focus })
watch(() => props.open, () => nextTick(focus))
function searchClick(event: MouseEvent) {
  if (busy.value || event.detail > 1) return
  if (!props.searchable) emit('update:open', !props.open)
  else if (!props.open && !props.search) emit('update:open', true)
  else emit('submit')
}
function onKey(event: KeyboardEvent) {
  if (busy.value || event.isComposing || event.repeat) return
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
  <div
    ref="root"
    class="filter-trigger"
    data-slot="root"
    :class="ui.root({ class: [props.class, props.b24ui?.root] })"
    :aria-busy="props.loading"
    @keydown.esc="onKey"
  >
    <div v-if="!props.open" data-compact data-slot="compact" :class="ui.compact({ class: props.b24ui?.compact })">
      <B24Button
        data-slot="compactButton"
        :icon="builtInIcons.filterFunnel"
        size="md"
        :b24ui="{ leadingIcon: 'size-6' }"
        color="air-secondary-no-accent"
        :aria-label="caption + ' (' + count + ')'"
        aria-haspopup="dialog"
        :aria-expanded="false"
        :disabled="busy"
        :loading="props.loading"
        @click="emit('update:open', true)"
      />
      <B24Badge
        v-if="count"
        size="xss"
        data-slot="badge"
        :class="ui.badge({ class: props.b24ui?.badge })"
        :b24ui="{ wrapper: 'h-4' }"
        aria-hidden="true"
        :label="count > 99 ? '99+' : count"
      />
    </div>
    <div
      data-full
      :data-open="props.open"
      :data-typing="!!props.search"
      class="style-blurred-bg-input"
      data-slot="full"
      :class="ui.full({ class: props.b24ui?.full })"
      @click.self="!busy && emit('update:open', true)"
    >
      <B24Button
        v-for="token in visible"
        :key="token.id"
        data-token
        data-slot="token"
        :class="ui.token({ class: props.b24ui?.token })"
        size="sm"
        color="air-secondary"
        :title="token.label"
        :aria-label="props.removeLabel + ' ' + token.label"
        :trailing-icon="icons.close"
        :disabled="busy"
        @click="emit('remove', token); nextTick(focus)"
      >
        <span data-slot="tokenLabel" :class="ui.tokenLabel({ class: props.b24ui?.tokenLabel })">{{ token.label }}</span>
      </B24Button>
      <div v-if="remaining.length" data-overflow data-slot="overflow" :class="ui.overflow({ class: props.b24ui?.overflow })">
        <B24Button
          size="sm"
          color="air-secondary"
          data-slot="more"
          :class="ui.more({ class: props.b24ui?.more })"
          :title="details"
          :label="'и ещё ' + remaining.length"
          aria-haspopup="dialog"
          :aria-expanded="props.open"
          :disabled="busy"
          @click="emit('update:open', true)"
        />
        <B24Button
          size="sm"
          color="air-secondary"
          data-slot="removeGroup"
          :class="ui.removeGroup({ class: props.b24ui?.removeGroup })"
          :icon="icons.close"
          :aria-label="props.removeLabel + ' остальные условия (' + remaining.length + ')'"
          :disabled="busy"
          @click="emit('removeGroup', remaining); nextTick(focus)"
        />
      </div>
      <div v-if="props.searchable" data-entry data-slot="entry" :class="ui.entry({ class: props.b24ui?.entry })" @click.self="!busy && emit('update:open', true)">
        <B24Input
          data-slot="input"
          :class="ui.input({ class: props.b24ui?.input })"
          no-border
          :model-value="props.search"
          :placeholder="remaining.length && props.label === 'Фильтр и поиск' ? 'Поиск' : props.label"
          :aria-label="props.label"
          aria-haspopup="dialog"
          :aria-expanded="props.open"
          :disabled="busy"
          @click="emit('update:open', true)"
          @keydown.enter="onKey"
          @keydown.down.prevent="emit('update:open', true)"
          @update:model-value="emit('update:search', String($event))"
        />
      </div>
      <B24Button
        data-search-button
        :label="!props.searchable && !count ? caption : undefined"
        :aria-expanded="!props.searchable ? props.open : undefined"
        :aria-haspopup="!props.searchable ? 'dialog' : undefined"
        :data-filter-only="!props.searchable || undefined"
        :icon="props.searchable ? icons.search : builtInIcons.filterFunnel"
        size="sm"
        data-slot="searchButton"
        :class="ui.searchButton({ class: props.b24ui?.searchButton })"
        :aria-label="props.searchable && (props.open || props.search) ? 'Искать' : caption"
        color="air-tertiary-no-accent"
        :loading="props.loading"
        :disabled="busy"
        @click="searchClick"
      />
      <B24Button
        v-if="count || (props.searchable && props.search)"
        data-clear-button
        :icon="icons.close"
        size="sm"
        data-slot="clearButton"
        :class="ui.clearButton({ class: props.b24ui?.clearButton })"
        :aria-label="props.clearLabel"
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
  [data-search-button]:not([data-filter-only]), [data-clear-button] {
    display: none;
  }
  [data-filter-only] :deep([data-slot="label"]) {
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
