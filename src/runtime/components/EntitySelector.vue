<script lang="ts">
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/entity-selector'
import type { ComponentConfig, SlotClass } from '../types/tv'
import type { EntityOption, EntityProvider, FieldSchema, FilterScope, OptionQuery } from '../types/filter'

type EntitySelector = ComponentConfig<typeof theme, AppConfig, 'entitySelector'>

export interface EntitySelectorProps {
  class?: SlotClass
  b24ui?: EntitySelector['slots']
  field: FieldSchema
  scope: FilterScope
  provider: EntityProvider
  modelValue?: EntityOption[]
  disabled?: boolean
  departments?: boolean
  debounce?: number
  multiple?: boolean
}
export interface EntitySelectorEmits {
  'update:modelValue': [value: EntityOption[]]
  'cancel': []
  'invalid': [reason: string | undefined]
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useElementSize } from '@vueuse/core'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { entityKey, entityRef, entityScope, selectable, toggleEntity, validEntityRef } from '../utils/entitySelection'
import { tv } from '../utils/tv'
import B24Popover from './Popover.vue'
import B24Button from './Button.vue'
import B24Input from './Input.vue'
import B24Avatar from './Avatar.vue'
import { useThemeIcons } from '../composables/useThemeIcons'

const icons = useThemeIcons()

const _props = withDefaults(defineProps<EntitySelectorProps>(), { debounce: 250, multiple: undefined })
const props = useComponentProps('entitySelector', _props, theme)
const emit = defineEmits<EntitySelectorEmits>()
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as EntitySelector['AppConfig']
const ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.entitySelector)())
const finder = computed(() => props.field.entityType === 'contact' || props.field.entityType === 'company')
const panelSize = computed(() => finder.value ? ui.value.finder({ class: props.b24ui?.finder }) : props.field.entityType === 'product' ? ui.value.product({ class: props.b24ui?.product }) : ui.value.staff({ class: props.b24ui?.staff }))
const scopeKey = computed(() => entityScope(props.field, props.scope))
// CSS zoom changes the body's layout width without changing viewport units.
const { width: bodyWidth } = useElementSize(typeof document === 'undefined' ? null : document.body)
const open = ref(false)
const search = ref('')
const tree = ref(false)
const path = ref<EntityOption[]>([])
const items = ref<EntityOption[]>([])
const draft = ref<EntityOption[]>([])
const loading = ref(false)
const denied = ref(false)
const error = ref('')
const more = ref(false)
const page = ref(0)
const locked = computed(() => !scopeKey.value || denied.value || props.disabled)
const selected = computed(() => scopeKey.value && !denied.value ? props.modelValue ?? [] : [])
const category = computed(() => search.value.trim() ? 'search' : tree.value ? 'departments' : 'recent')
const allowMultiple = computed(() => props.multiple ?? props.field.multiple)
function selectionError(values: EntityOption[]) {
  if (!allowMultiple.value && values.length > 1) return 'Выберите одну сущность'
  if (values.some(item => !selectable(item, props.field) || (item.all && values.length > 1))) return 'Проверьте выбранные значения'
}
const draftError = computed(() => selectionError(draft.value))
const chosen = (item: EntityOption) => draft.value.some(v => entityKey(v) === entityKey(item))
let generation = 0
let timer: ReturnType<typeof setTimeout> | undefined
let controller: AbortController | undefined

function abort() {
  generation++
  clearTimeout(timer)
  controller?.abort()
  loading.value = false
}
onBeforeUnmount(abort)

function close(cancel = true) {
  abort()
  if (open.value && cancel) emit('cancel')
  open.value = false
  draft.value = []
  items.value = []
  search.value = ''
  tree.value = false
  path.value = []
  error.value = ''
}

watch([scopeKey, () => props.provider], () => {
  close()
  denied.value = false
  if (props.modelValue?.length) emit('update:modelValue', [])
}, { flush: 'sync' })
watch(allowMultiple, () => {
  if (open.value) close()
})
watch(() => props.disabled, (disabled) => {
  if (disabled) close()
})
watch(() => props.modelValue, () => {
  if (open.value) close()
}, { deep: true })
watch(() => denied.value || !scopeKey.value ? 'Нет доступа' : selectionError(selected.value), reason => emit('invalid', reason), { immediate: true })

async function load() {
  if (!open.value || locked.value) return
  abort()
  const current = generation
  controller = new AbortController()
  const parent = path.value.at(-1)
  const query: OptionQuery = {
    scope: { ...props.scope }, search: search.value.trim(), category: category.value,
    parent: category.value === 'departments' && parent ? entityRef(parent) : undefined, page: page.value + 1, limit: 20
  }
  loading.value = true
  error.value = ''
  try {
    const result = await props.provider.listEntities(props.field.key, query, controller.signal)
    if (generation !== current) return
    const unique = new Map(items.value.map(v => [entityKey(v), v]))
    for (const item of result.items) {
      if (validEntityRef(item, props.field)) unique.set(entityKey(item), item)
    }
    items.value = [...unique.values()]
    more.value = result.more
    page.value = query.page
  } catch (e) {
    if (generation !== current) return
    const failure = e as { code?: string, status?: number }
    if (failure?.code === 'forbidden' || failure?.status === 403 || failure?.status === 401) {
      denied.value = true
      close()
      emit('update:modelValue', [])
      return
    }
    error.value = 'Не удалось загрузить варианты'
  } finally {
    if (generation === current) loading.value = false
  }
}

function refresh() {
  abort()
  items.value = []
  page.value = 0
  more.value = false
  error.value = ''
  if (!open.value) return
  if (category.value !== 'search') return void load()
  loading.value = true
  timer = setTimeout(load, props.debounce)
}
watch(search, refresh, { flush: 'sync' })

function navigate(toTree: boolean, parents: EntityOption[] = []) {
  tree.value = toTree
  path.value = parents
  if (search.value) search.value = ''
  else refresh()
}
function toggle(show: boolean) {
  if (!show || locked.value) return close()
  draft.value = [...selected.value]
  open.value = true
  refresh()
}
function apply() {
  if (locked.value || !open.value || draftError.value || loading.value || error.value) return
  const next = [...draft.value]
  close(false)
  emit('update:modelValue', next)
}
function remove(item: EntityOption) {
  if (!locked.value) emit('update:modelValue', selected.value.filter(v => entityKey(v) !== entityKey(item)))
}
function move(event: KeyboardEvent) {
  const buttons = Array.from((event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
  const index = buttons.findIndex(b => b === event.target)
  if (event.key === 'ArrowDown') buttons[index + 1]?.focus()
  else if (event.key === 'ArrowUp') buttons[index - 1]?.focus()
  else if (event.key === 'Home') buttons[0]?.focus()
  else if (event.key === 'End') buttons.at(-1)?.focus()
  else return
  event.preventDefault()
}
</script>

<template>
  <div data-slot="root" :class="ui.root({ class: [props.b24ui?.root, props.class] })" role="group" :aria-label="props.field.title">
    <B24Button
      v-for="item in selected"
      :key="entityKey(item)"
      data-slot="chip"
      :disabled="locked"
      size="sm"
      color="air-secondary-accent"
      :label="item.label + ' ×'"
      :aria-label="'Удалить ' + item.label"
      :class="ui.chip({ class: props.b24ui?.chip })"
      @click="remove(item)"
    />
    <span v-if="!scopeKey || denied" data-slot="denied" role="alert">{{ props.field.reason || 'Нет доступа' }}</span>
    <B24Popover v-else data-slot="popover" :open="open" :content="{ align: 'start', collisionPadding: 10 }" @update:open="toggle">
      <B24Button
        data-slot="trigger"
        :disabled="locked"
        :aria-label="props.field.title + ' · Выбрать'"
        :class="ui.trigger({ class: props.b24ui?.trigger })"
        :icon="icons.search"
        :b24ui="{ baseLine: 'justify-end pe-2' }"
        color="air-tertiary-no-accent"
      />
      <template #content>
        <div data-slot="panel" :class="[ui.panel({ class: props.b24ui?.panel }), panelSize]" :style="{ maxWidth: bodyWidth ? Math.max(0, bodyWidth - 24) + 'px' : undefined }">
          <B24Input v-model="search" data-slot="search" aria-label="Поиск" placeholder="Поиск" class="w-full" />
          <div data-slot="body" :class="ui.body({ class: [finder && '@[560px]:flex-row-reverse', props.b24ui?.body] })">
            <div v-if="props.departments || finder" data-slot="tabs" :class="ui.tabs({ class: [finder && '@[560px]:w-40 @[560px]:items-start @[560px]:border-s @[560px]:border-(--ui-color-divider-default) @[560px]:ps-2', props.b24ui?.tabs] })">
              <B24Button
                data-slot="recent"
                size="sm"
                :color="category === 'recent' ? 'air-secondary-accent' : 'air-tertiary'"
                :label="finder ? 'Последние' : 'Недавние'"
                :class="finder && '@[560px]:w-full'"
                :aria-pressed="category === 'recent'"
                @click="navigate(false)"
              />
              <B24Button
                v-if="props.departments"
                data-slot="departments"
                size="sm"
                :color="category === 'departments' ? 'air-secondary-accent' : 'air-tertiary'"
                label="Отделы"
                :aria-pressed="category === 'departments'"
                @click="navigate(true)"
              />
            </div>
            <div data-slot="results" :class="[ui.results({ class: props.b24ui?.results }), finder && ui.columns({ class: props.b24ui?.columns })]" :aria-busy="loading" @keydown="move">
              <div v-if="category === 'departments'" data-slot="path" role="tree" aria-label="Путь отдела">
                <B24Button
                  v-for="(node, index) in path"
                  :key="entityKey(node)"
                  data-slot="ancestor"
                  role="treeitem"
                  :aria-level="index + 1"
                  aria-expanded="true"
                  :label="'− ' + node.label"
                  :class="ui.chip({ class: props.b24ui?.chip })"
                  @click="navigate(true, path.slice(0, index))"
                />
              </div>
              <div v-for="item in items" :key="entityKey(item)" data-slot="row" :class="ui.row({ class: props.b24ui?.row })">
                <B24Button
                  v-if="item.hasChildren && props.departments"
                  data-slot="expand"
                  :disabled="item.disabled"
                  :aria-label="'Раскрыть ' + item.label"
                  label="+"
                  aria-expanded="false"
                  @click="navigate(true, [...path, item])"
                />
                <B24Button
                  v-if="!item.hasChildren || item.recursive !== undefined"
                  data-slot="item"
                  :class="ui.item({ class: [finder && 'h-10', props.b24ui?.item] })"
                  :title="item.label"
                  :b24ui="{ baseLine: ui.line({ class: props.b24ui?.line }) }"
                  :color="chosen(item) ? 'air-secondary-accent' : 'air-tertiary'"
                  :label="(chosen(item) ? '✓ ' : '') + item.label"
                  :aria-pressed="chosen(item)"
                  :disabled="!selectable(item, props.field)"
                  @click="draft = toggleEntity(draft, item, allowMultiple, props.field)"
                >
                  <template v-if="!item.all && ['user', 'contact', 'company'].includes(item.entityType)" #leading>
                    <B24Avatar data-slot="avatar" size="md" :alt="item.label" aria-hidden="true" />
                  </template>
                </B24Button>
                <span v-else data-slot="itemLabel" class="wrap-anywhere">{{ item.label }}</span>
              </div>
              <span v-if="loading" data-slot="loading" role="status">Загрузка…</span>
              <div v-else-if="error" data-slot="error" role="alert">
                {{ error }}
                <B24Button data-slot="retry" label="Повторить" @click="load" />
              </div>
              <B24Button v-else-if="more" data-slot="more" label="Ещё" @click="load" />
              <div v-else-if="!items.length" data-slot="empty" role="status" :class="ui.empty({ class: props.b24ui?.empty })">
                <span data-slot="emptyTitle">{{ search.trim() ? 'Нет совпадений' : 'Ничего не найдено' }}</span>
                <span v-if="search.trim()" data-slot="emptyHint" class="text-description">Попробуйте изменить условия поиска</span>
              </div>
            </div>
          </div>
          <span v-if="draftError" data-slot="draftError" role="alert">{{ draftError }}</span>
          <div data-slot="actions" :class="ui.actions({ class: props.b24ui?.actions })">
            <B24Button data-slot="apply" color="air-primary" :label="'Выбрать · ' + draft.length" :disabled="loading || !!error || !!draftError" @click="apply" />
            <B24Button data-slot="cancel" label="Отмена" @click="close()" />
          </div>
        </div>
      </template>
    </B24Popover>
  </div>
</template>
