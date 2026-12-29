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
  const target = compact?.getClientRects().length ? compact : input
  target?.focus({ preventScroll: true })
}
defineExpose({ focus })
watch(() => props.open, () => nextTick(focus))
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
    <div v-if="!open" data-compact class="relative w-fit">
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
        class="pointer-events-none absolute -end-1 -top-1 h-4 min-w-4 justify-center rounded-full px-1 text-[11px] font-semibold"
        :b24ui="{ wrapper: 'h-4' }"
        aria-hidden="true"
        :label="count > 99 ? '99+' : count"
      />
    </div>
    <div
      data-full
      :data-open="open"
      class="style-blurred-bg-input flex min-w-0 flex-nowrap items-center gap-1 rounded-(--ui-border-radius-md) px-1 ring ring-inset ring-(--ui-color-design-outline-stroke) focus-within:ring-2 focus-within:ring-(--ui-color-design-outline-focused-stroke)"
    >
      <B24Button
        v-for="token in visible"
        :key="token.id"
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
      <B24Input
        class="min-w-[min(28cqw,9rem)] flex-1"
        no-border
        :model-value="search"
        :placeholder="remaining.length && label === 'Фильтр и поиск' ? 'Поиск' : label"
        :aria-label="label"
        aria-haspopup="dialog"
        :aria-expanded="open"
        :disabled="busy"
        :loading="loading"
        :icon="icons.search"
        trailing
        :b24ui="{ trailing: 'pointer-events-none pe-0!' }"
        @click="emit('update:open', true)"
        @keydown.enter="onKey"
        @keydown.down.prevent="emit('update:open', true)"
        @update:model-value="emit('update:search', String($event))"
      />
      <B24Button
        v-if="count || search"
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
[data-compact] {
  display: none;
}
@container filter-search (max-width: 350px) {
  [data-compact] {
    display: block;
  }
  [data-full][data-open="false"] {
    display: none;
  }
}
</style>
