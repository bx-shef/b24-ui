<script setup lang="ts">
import type { FieldKey, FieldSchema } from '../types/filter'
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useComponentProps } from '../composables/useComponentProps'
import { builtInIcons } from '../dictionary/built-in-icons'
import icons from '../dictionary/components'
import B24Modal from './Modal.vue'
import B24Checkbox from './Checkbox.vue'
import B24Button from './Button.vue'
import B24Icon from './Icon.vue'
import B24Input from './Input.vue'

const _props = withDefaults(defineProps<{
  fields: readonly FieldSchema[]
  mode: 'filter' | 'columns'
  modelValue: readonly FieldKey[]
  defaults?: readonly FieldKey[]
  live?: boolean
  searchable?: boolean
  flat?: boolean
  title?: string
  columns?: 1 | 2 | 3 | 4
  reorderable?: boolean
  loading?: boolean
  disabled?: boolean
  error?: string
}>(), { searchable: true })
const props = useComponentProps('fieldCatalogDialog', _props)
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{
  'update:modelValue': [keys: FieldKey[]]
  'apply': [keys: FieldKey[]]
  'cancel': []
  'change': [key: FieldKey, checked: boolean]
  'reorder': [keys: FieldKey[]]
}>()
const hiddenGroups = ref(new Set<string>())
const groupTitle = (field: FieldSchema) => props.flat ? '' : field.group || 'Поля'

function toggleGroup(title: string) {
  if (hiddenGroups.value.has(title)) hiddenGroups.value.delete(title)
  else hiddenGroups.value.add(title)
}

const search = ref('')
const searchBox = useTemplateRef('searchBox')
function clearSearch() {
  search.value = ''
  searchBox.value?.inputRef?.focus()
}
const list = ref<HTMLElement>()
watch(search, () => {
  if (list.value) list.value.scrollTop = 0
})
const draft = ref(new Set<FieldKey>())
const catalog = computed(() => {
  const flag = props.mode === 'filter' ? 'filterable' : 'displayable'
  return props.fields.filter(f => f.permissions[flag] && f.capabilities[flag])
})
const groupTitles = computed(() => [...new Set(catalog.value.map(groupTitle))])
const compactColumns = computed(() => props.mode === 'columns' && !props.flat && catalog.value.length > 0
  && catalog.value.every(f => f.group === catalog.value[0]?.group))
const blocked = computed(() => props.disabled || props.loading || !!props.error || !catalog.value.length)
const locked = (field: FieldSchema) => !!(field.required || field.disabled)

const opening = ref<FieldKey[]>([])
function reset(defaults = false) {
  const saved = new Set(opening.value)
  const initial = props.defaults && new Set(props.defaults)
  const next = new Set<FieldKey>()
  for (const f of catalog.value) {
    const preferred = initial?.has(f.key) ?? (props.mode === 'filter' ? f.defaultFilter : f.defaultColumn)
    if (f.required || (defaults && !f.disabled ? preferred : saved.has(f.key))) next.add(f.key)
  }
  const order = defaults ? props.defaults ?? [] : opening.value
  draft.value = new Set([...order.filter(key => next.has(key)), ...next])
}

// A change of selection context discards the previous draft, including search.
function resetDraft() {
  hiddenGroups.value.clear()
  search.value = ''
  reset()
}
function startDraft() {
  opening.value = [...props.modelValue]
  resetDraft()
}
watch([open, () => props.mode, () => props.flat, () => props.fields], startDraft, { immediate: true, deep: true })
function matchesModel() {
  return props.modelValue.length === draft.value.size && [...draft.value].every((key, i) => props.modelValue[i] === key)
}
watch(() => props.modelValue, () => {
  if (!props.live || !matchesModel()) startDraft()
}, { deep: true })
function publish() {
  if (props.live && !blocked.value && !matchesModel()) emit('update:modelValue', [...draft.value])
}
function resetSelection(defaults: boolean) {
  if (defaults) reset(true)
  else resetDraft()
  publish()
}

const results = computed(() => {
  const term = props.searchable ? search.value.trim().toLowerCase() : ''
  return catalog.value.filter(f => !hiddenGroups.value.has(groupTitle(f))
    && [f.title, f.name, f.key].some(v => v.toLowerCase().includes(term)))
})
const groups = computed(() => {
  const sections = new Map<string, FieldSchema[]>()
  for (const f of results.value) {
    const title = groupTitle(f)
    if (!sections.has(title)) sections.set(title, [])
    sections.get(title)!.push(f)
  }
  return sections
})
const checkboxUi = {
  base: 'size-[13px] rounded-[2px] ring-(--ui-color-base-4)',
  indicator: 'rounded-[2px] ring-0',
  container: 'h-[18px]',
  wrapper: 'min-w-0 wrap-anywhere text-sm leading-[18px]'
}
const editable = (fields: FieldSchema[]) => fields.filter(f => !locked(f))
function state(fields: FieldSchema[]) {
  const items = editable(fields)
  const count = items.filter(f => draft.value.has(f.key)).length
  return count === 0 ? false : count === items.length ? true : 'indeterminate'
}
function set(fields: FieldSchema[], checked: boolean) {
  if (blocked.value) return
  for (const field of editable(fields)) {
    if (draft.value.has(field.key) === checked) continue
    if (checked) draft.value.add(field.key)
    else draft.value.delete(field.key)
    emit('change', field.key, checked)
  }
  publish()
}
function cancel() {
  resetSelection(false)
  emit('cancel')
  open.value = false
}
function apply() {
  if (blocked.value) return
  if (!props.live || !matchesModel()) emit('update:modelValue', [...draft.value])
  emit('apply', [...draft.value])
  open.value = false
}
const ordered = computed(() => {
  if (!props.reorderable) return []
  const byKey = new Map(catalog.value.map(field => [field.key, field]))
  return [...draft.value].flatMap(key => byKey.get(key) ?? [])
})
function move(index: number, delta: number) {
  const target = index + delta
  const keys = [...draft.value]
  if (blocked.value || !props.reorderable || !keys[index] || !keys[target]) return
  keys.splice(target, 0, ...keys.splice(index, 1))
  draft.value = new Set(keys)
  emit('reorder', keys)
  publish()
}
defineExpose({ apply, cancel, reset: () => resetSelection(true) })
</script>

<template>
  <B24Modal
    v-model:open="open"
    :title="props.title ?? (props.mode === 'filter' ? 'Настройка полей фильтра' : 'Столбцы таблицы')"
    :b24ui="{
      content: compactColumns ? 'max-w-[34rem]' : 'max-w-[50rem]',
      header: 'sm:ps-[34px] sm:pe-4 pt-3 pb-2 min-[700px]:min-h-[51px]',
      title: 'font-medium',
      body: 'flex min-h-0 flex-col overflow-hidden sm:px-[30px]',
      footer: 'shrink-0 py-2 sm:pt-0 sm:pb-1.5 sm:px-[30px] max-[700px]:flex-row! max-[700px]:items-center!'
    }"
  >
    <template v-if="$slots.default" #default>
      <slot />
    </template>
    <template #body>
      <div data-slot="catalog" class="flex min-h-0 flex-col wrap-anywhere" :aria-busy="props.loading">
        <div v-if="props.searchable || groupTitles.length > 1" class="flex shrink-0 flex-wrap items-center gap-2 pt-1 pb-3 min-[700px]:pb-6">
          <B24Input
            v-if="props.searchable"
            ref="searchBox"
            v-model="search"
            class="w-full min-w-0 sm:w-52"
            :b24ui="{ base: 'h-10 text-sm' }"
            aria-label="Поиск по полям"
            placeholder="Поиск по полям"
            :disabled="props.disabled || props.loading"
            autofocus
          >
            <template #trailing>
              <B24Button
                v-if="search"
                aria-label="Очистить поиск по полям"
                :icon="icons.close"
                color="air-tertiary-no-accent"
                size="sm"
                class="pointer-events-auto"
                :disabled="props.disabled || props.loading"
                @click="clearSearch"
              />
              <B24Icon v-else :name="icons.search" class="size-4 text-description" aria-hidden="true" />
            </template>
          </B24Input>
          <div
            v-if="groupTitles.length > 1 && !props.error && !props.loading"
            role="group"
            aria-label="Группы полей"
            class="-mb-2 flex max-h-[20dvh] min-w-0 max-w-full flex-wrap gap-3 overflow-y-auto p-2 sm:ms-auto max-sm:gap-2"
          >
            <B24Button
              v-for="category in groupTitles"
              :key="category"
              class="max-w-full min-w-0 rounded-md min-[700px]:h-10 min-[700px]:text-sm aria-pressed:border-(--ui-color-accent-main-primary)"
              size="sm"
              color="air-secondary-accent"
              :label="category"
              :title="category"
              :aria-pressed="!hiddenGroups.has(category)"
              :disabled="props.disabled"
              @click="toggleGroup(category)"
            >
              <template #trailing>
                <span v-if="!hiddenGroups.has(category)" aria-hidden="true" class="absolute -top-1.5 -end-1.5 grid size-3.5 place-items-center rounded-full bg-[#22c4ff] text-white">
                  <component :is="icons.check" class="size-3" />
                </span>
              </template>
            </B24Button>
          </div>
        </div>
        <p v-if="props.error" role="alert" data-slot="error">{{ props.error }}</p>
        <p v-else-if="props.loading" role="status" data-slot="loading">Загрузка полей…</p>
        <div v-else ref="list" data-slot="list" class="min-h-0 space-y-7 overflow-y-auto overscroll-contain pb-4 scrollbar-thin">
          <div v-if="!results.length" role="status" data-slot="empty" class="flex min-h-48 flex-col items-center justify-center gap-2 py-5 text-center">
            <template v-if="catalog.length && hiddenGroups.size !== groupTitles.length">
              <svg aria-hidden="true" class="mb-2 h-20 w-28 text-(--ui-color-accent-main-primary)" viewBox="0 0 112 80" fill="none" stroke="currentColor">
                <rect
                  x="9"
                  y="8"
                  width="80"
                  height="62"
                  rx="4"
                  stroke-dasharray="2 2"
                  opacity=".35"
                />
                <path d="M18 17h23m-23 8h32m-32 13h37m-37 11h33m-33 11h43" stroke-width="4" stroke-linecap="round" opacity=".16" />
                <circle cx="75" cy="38" r="20" stroke-width="4" />
                <path d="m90 53 15 15" stroke-linecap="round" stroke-width="5" />
              </svg>
              <span class="text-[22px] leading-7">Не найдено</span>
              <span class="text-sm text-description">Измените параметры поиска</span>
            </template>
            <span v-else>{{ catalog.length ? 'Выберите группу полей' : 'Нет доступных полей' }}</span>
          </div>
          <ol v-if="ordered.length > 1 && !search" aria-label="Порядок выбранных элементов">
            <li v-for="(field, index) in ordered" :key="field.key" class="flex items-center gap-1">
              <span class="me-auto truncate text-sm">{{ field.title }}</span>
              <B24Button
                v-for="delta in [-1, 1]"
                :key="delta"
                size="xs"
                color="air-tertiary-no-accent"
                :icon="delta < 0 ? icons.chevronUp : icons.chevronDown"
                :aria-label="(delta < 0 ? 'Выше ' : 'Ниже ') + field.title"
                :disabled="blocked || !ordered[index + delta]"
                @click="move(index, delta)"
              />
            </li>
          </ol>
          <section v-for="[sectionName, items] in groups" :key="sectionName" data-slot="section" :aria-label="sectionName || 'Поля'">
            <h3 v-if="sectionName" class="mb-3 border-b border-(--ui-color-divider-default) pb-2 text-[17px] leading-[22px] font-normal min-[700px]:mb-5">
              {{ sectionName }}
            </h3>
            <div
              data-slot="fields"
              class="grid grid-cols-1 gap-x-[5px] gap-y-1.5 p-px sm:grid-flow-col sm:grid-cols-(--catalog-cols) sm:grid-rows-(--catalog-rows) min-[700px]:grid-cols-(--wide-cols) min-[700px]:grid-rows-(--wide-rows)"
              :style="{
                '--catalog-cols': 'repeat(' + Math.min(props.columns ?? 2, 2) + ', minmax(0, 1fr))',
                '--catalog-rows': 'repeat(' + Math.ceil(items.length / Math.min(props.columns ?? 2, 2)) + ', auto)',
                '--wide-cols': 'repeat(' + (props.columns ?? (compactColumns ? 2 : 4)) + ', minmax(0, 1fr))',
                '--wide-rows': 'repeat(' + Math.ceil(items.length / (props.columns ?? (compactColumns ? 2 : 4))) + ', auto)'
              }"
            >
              <div v-for="f in items" :key="f.key" class="flex min-w-0 items-center">
                <B24Checkbox
                  as="label"
                  class="min-w-0 flex-1 rounded-md p-1.5 has-enabled:cursor-pointer"
                  :class="{ 'bg-(--ui-color-design-selection-bg)': draft.has(f.key) }"
                  :label="f.title"
                  :title="f.title"
                  :aria-label="[f.group, f.title].filter(Boolean).join(', ')"
                  :description="f.reason || (f.required ? 'Обязательное поле' : undefined)"
                  :b24ui="{ ...checkboxUi, label: 'min-[700px]:truncate', description: f.required && !f.reason ? 'sr-only' : '' }"
                  :model-value="draft.has(f.key)"
                  :disabled="blocked || locked(f)"
                  @update:model-value="set([f], $event === true)"
                >
                  <template #label>
                    <span class="flex min-w-0 items-center gap-1">
                      <span class="truncate" :title="f.title">{{ f.title }}</span>
                      <B24Icon v-if="locked(f)" :name="builtInIcons.lockSmall" class="ms-auto size-4 shrink-0 text-description" aria-hidden="true" />
                    </span>
                  </template>
                </B24Checkbox>
                <slot name="actions" :field="f" :selected="draft.has(f.key)" />
              </div>
            </div>
          </section>
        </div>
      </div>
    </template>
    <template #footer>
      <div
        class="flex w-full min-w-0 flex-wrap items-center justify-end gap-2 border-t border-(--ui-color-divider-default) pt-2 min-[700px]:pt-3.5 max-sm:gap-1"
        :class="{ 'min-[700px]:grid min-[700px]:grid-cols-[1fr_auto_1fr]': !compactColumns }"
      >
        <div v-if="!props.error && !props.loading && catalog.length" data-slot="controls" class="me-auto min-w-0 p-1.5">
          <B24Checkbox
            as="label"
            label="Выбрать всё"
            title="Выбрать или снять выбор со всех видимых полей"
            :b24ui="checkboxUi"
            :model-value="state(results)"
            :disabled="blocked || !editable(results).length"
            @update:model-value="set(results, $event === true)"
          />
        </div>
        <div class="order-last flex flex-wrap justify-center gap-2 max-[699px]:w-full min-[700px]:order-none min-[700px]:col-start-2">
          <template v-if="props.mode === 'filter'">
            <B24Button
              label="Применить"
              size="lg"
              color="air-secondary"
              :disabled="blocked"
              @click="apply"
            />
            <B24Button label="Отменить" size="lg" color="air-tertiary-no-accent" @click="cancel" />
          </template>
          <template v-else>
            <B24Button label="Применить" size="lg" color="air-primary" :disabled="blocked" @click="apply" />
            <B24Button label="Отмена" size="lg" color="air-tertiary-no-accent" @click="cancel" />
          </template>
        </div>
        <B24Button
          v-if="!props.error && !props.loading && catalog.length"
          :disabled="blocked"
          :icon="builtInIcons.undo"
          class="justify-self-end"
          size="sm"
          color="air-tertiary-no-accent"
          label="По умолчанию"
          @click="resetSelection(true)"
        />
      </div>
    </template>
  </B24Modal>
</template>
