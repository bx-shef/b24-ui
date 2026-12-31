<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import type { FieldKey, FieldSchema } from '../types/filter'
import type { ComponentConfig, SlotClass } from '../types/tv'
import theme from '#build/b24ui/field-catalog-dialog'

type FieldCatalogDialog = ComponentConfig<typeof theme, AppConfig, 'fieldCatalogDialog'>

export interface FieldCatalogDialogProps {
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
  class?: SlotClass
  b24ui?: FieldCatalogDialog['slots']
}

export interface FieldCatalogDialogEmits {
  'update:modelValue': [keys: FieldKey[]]
  'apply': [keys: FieldKey[]]
  'cancel': []
  'change': [key: FieldKey, checked: boolean]
  'reorder': [keys: FieldKey[]]
}

export interface FieldCatalogDialogSlots {
  default?(props: { b24ui: FieldCatalogDialog['b24ui'] }): VNode[]
  actions?(props: { b24ui: FieldCatalogDialog['b24ui'], field: FieldSchema, selected: boolean }): VNode[]
}
</script>

<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { tv } from '../utils/tv'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { builtInIcons } from '../dictionary/built-in-icons'
import { useThemeIcons } from '../composables/useThemeIcons'
import B24Modal from './Modal.vue'
import B24Checkbox from './Checkbox.vue'
import B24Button from './Button.vue'
import B24Icon from './Icon.vue'
import B24Input from './Input.vue'

const icons = useThemeIcons()

const _props = withDefaults(defineProps<FieldCatalogDialogProps>(), { searchable: true })
const props = useComponentProps('fieldCatalogDialog', _props, theme)
const open = defineModel<boolean>('open', { default: false })
defineSlots<FieldCatalogDialogSlots>()
const emit = defineEmits<FieldCatalogDialogEmits>()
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
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as FieldCatalogDialog['AppConfig']
const ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.fieldCatalogDialog)({ compact: compactColumns.value }))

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
const checkboxUi = computed(() => ({
  base: ui.value.checkboxBase({ class: props.b24ui?.checkboxBase }),
  indicator: ui.value.checkboxIndicator({ class: props.b24ui?.checkboxIndicator }),
  container: ui.value.checkboxContainer({ class: props.b24ui?.checkboxContainer }),
  wrapper: ui.value.checkboxWrapper({ class: props.b24ui?.checkboxWrapper })
}))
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
    data-slot="dialog"
    :title="props.title ?? (props.mode === 'filter' ? 'Настройка полей фильтра' : 'Столбцы таблицы')"
    :b24ui="{
      content: ui.content({ class: props.b24ui?.content }),
      header: ui.header({ class: props.b24ui?.header }),
      title: ui.title({ class: props.b24ui?.title }),
      body: ui.body({ class: props.b24ui?.body }),
      footer: ui.modalFooter({ class: props.b24ui?.modalFooter })
    }"
  >
    <template v-if="$slots.default" #default>
      <slot :b24ui="ui" />
    </template>
    <template #body>
      <div data-slot="catalog" :class="ui.root({ class: [props.b24ui?.root, props.class] })" :aria-busy="props.loading">
        <div v-if="props.searchable || groupTitles.length > 1" data-slot="toolbar" :class="ui.toolbar({ class: props.b24ui?.toolbar })">
          <B24Input
            v-if="props.searchable"
            ref="searchBox"
            v-model="search"
            data-slot="search"
            :class="ui.search({ class: props.b24ui?.search })"
            :b24ui="{ base: ui.searchBase({ class: props.b24ui?.searchBase }) }"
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
                data-slot="clear"
                :class="ui.clear({ class: props.b24ui?.clear })"
                :disabled="props.disabled || props.loading"
                @click="clearSearch"
              />
              <B24Icon v-else :name="icons.search" data-slot="searchIcon" :class="ui.searchIcon({ class: props.b24ui?.searchIcon })" aria-hidden="true" />
            </template>
          </B24Input>
          <div
            v-if="groupTitles.length > 1 && !props.error && !props.loading"
            role="group"
            aria-label="Группы полей"
            data-slot="groups"
            :class="ui.groups({ class: props.b24ui?.groups })"
          >
            <B24Button
              v-for="category in groupTitles"
              :key="category"
              data-slot="group"
              :class="ui.group({ class: props.b24ui?.group })"
              size="sm"
              color="air-secondary-accent"
              :label="category"
              :title="category"
              :aria-pressed="!hiddenGroups.has(category)"
              :disabled="props.disabled"
              @click="toggleGroup(category)"
            >
              <template #trailing>
                <span v-if="!hiddenGroups.has(category)" aria-hidden="true" data-slot="check" :class="ui.check({ class: props.b24ui?.check })">
                  <component :is="icons.check" data-slot="checkIcon" :class="ui.checkIcon({ class: props.b24ui?.checkIcon })" />
                </span>
              </template>
            </B24Button>
          </div>
        </div>
        <p v-if="props.error" role="alert" data-slot="error" :class="ui.error({ class: props.b24ui?.error })">{{ props.error }}</p>
        <p v-else-if="props.loading" role="status" data-slot="loading" :class="ui.loading({ class: props.b24ui?.loading })">Загрузка полей…</p>
        <div v-else ref="list" data-slot="list" :class="ui.list({ class: props.b24ui?.list })">
          <div v-if="!results.length" role="status" data-slot="empty" :class="ui.empty({ class: props.b24ui?.empty })">
            <template v-if="catalog.length && hiddenGroups.size !== groupTitles.length">
              <svg
                aria-hidden="true"
                data-slot="emptyIcon"
                :class="ui.emptyIcon({ class: props.b24ui?.emptyIcon })"
                viewBox="0 0 112 80"
                fill="none"
                stroke="currentColor"
              >
                <rect
                  data-slot="illustrationFrame"
                  x="9"
                  y="8"
                  width="80"
                  height="62"
                  rx="4"
                  stroke-dasharray="2 2"
                  opacity=".35"
                />
                <path data-slot="illustrationLines" d="M18 17h23m-23 8h32m-32 13h37m-37 11h33m-33 11h43" stroke-width="4" stroke-linecap="round" opacity=".16" />
                <circle data-slot="illustrationLens" cx="75" cy="38" r="20" stroke-width="4" />
                <path data-slot="illustrationHandle" d="m90 53 15 15" stroke-linecap="round" stroke-width="5" />
              </svg>
              <span data-slot="emptyTitle" :class="ui.emptyTitle({ class: props.b24ui?.emptyTitle })">Не найдено</span>
              <span data-slot="emptyDescription" :class="ui.emptyDescription({ class: props.b24ui?.emptyDescription })">Измените параметры поиска</span>
            </template>
            <span v-else data-slot="emptyMessage">{{ catalog.length ? 'Выберите группу полей' : 'Нет доступных полей' }}</span>
          </div>
          <ol v-if="ordered.length > 1 && !search" data-slot="order" :class="ui.order({ class: props.b24ui?.order })" aria-label="Порядок выбранных элементов">
            <li v-for="(field, index) in ordered" :key="field.key" data-slot="orderItem" :class="ui.orderItem({ class: props.b24ui?.orderItem })">
              <span data-slot="orderLabel" :class="ui.orderLabel({ class: props.b24ui?.orderLabel })">{{ field.title }}</span>
              <B24Button
                v-for="delta in [-1, 1]"
                :key="delta"
                data-slot="move"
                size="xs"
                color="air-tertiary-no-accent"
                :icon="delta < 0 ? icons.chevronUp : icons.chevronDown"
                :aria-label="(delta < 0 ? 'Выше ' : 'Ниже ') + field.title"
                :disabled="blocked || !ordered[index + delta]"
                @click="move(index, delta)"
              />
            </li>
          </ol>
          <section v-for="[sectionName, items] in groups" :key="sectionName" data-slot="section" :class="ui.section({ class: props.b24ui?.section })" :aria-label="sectionName || 'Поля'">
            <h3 v-if="sectionName" data-slot="sectionTitle" :class="ui.sectionTitle({ class: props.b24ui?.sectionTitle })">
              {{ sectionName }}
            </h3>
            <div
              data-slot="fields"
              :class="ui.fields({ class: props.b24ui?.fields })"
              :style="{
                '--catalog-cols': 'repeat(' + Math.min(props.columns ?? 2, 2) + ', minmax(0, 1fr))',
                '--catalog-rows': 'repeat(' + Math.ceil(items.length / Math.min(props.columns ?? 2, 2)) + ', auto)',
                '--wide-cols': 'repeat(' + (props.columns ?? (compactColumns ? 2 : 4)) + ', minmax(0, 1fr))',
                '--wide-rows': 'repeat(' + Math.ceil(items.length / (props.columns ?? (compactColumns ? 2 : 4))) + ', auto)'
              }"
            >
              <div v-for="f in items" :key="f.key" data-slot="field" :class="ui.field({ class: props.b24ui?.field })">
                <B24Checkbox
                  as="label"
                  data-slot="checkbox"
                  :class="ui.checkbox({ selected: draft.has(f.key), class: props.b24ui?.checkbox })"
                  :label="f.title"
                  :title="f.title"
                  :aria-label="[f.group, f.title].filter(Boolean).join(', ')"
                  :description="f.reason || (f.required ? 'Обязательное поле' : undefined)"
                  :b24ui="{
                    ...checkboxUi,
                    label: ui.checkboxLabel({ class: props.b24ui?.checkboxLabel }),
                    description: ui.checkboxDescription({ required: !!f.required && !f.reason, class: props.b24ui?.checkboxDescription })
                  }"
                  :model-value="draft.has(f.key)"
                  :disabled="blocked || locked(f)"
                  @update:model-value="set([f], $event === true)"
                >
                  <template #label>
                    <span data-slot="label" :class="ui.label({ class: props.b24ui?.label })">
                      <span data-slot="fieldTitle" :class="ui.fieldTitle({ class: props.b24ui?.fieldTitle })" :title="f.title">{{ f.title }}</span>
                      <B24Icon v-if="locked(f)" :name="builtInIcons.lockSmall" data-slot="lock" :class="ui.lock({ class: props.b24ui?.lock })" aria-hidden="true" />
                    </span>
                  </template>
                </B24Checkbox>
                <slot name="actions" :b24ui="ui" :field="f" :selected="draft.has(f.key)" />
              </div>
            </div>
          </section>
        </div>
      </div>
    </template>
    <template #footer>
      <div
        data-slot="footer"
        :class="ui.footer({ class: props.b24ui?.footer })"
      >
        <div v-if="!props.error && !props.loading && catalog.length" data-slot="controls" :class="ui.controls({ class: props.b24ui?.controls })">
          <B24Checkbox
            data-slot="selectAll"
            as="label"
            label="Выбрать всё"
            title="Выбрать или снять выбор со всех видимых полей"
            :b24ui="checkboxUi"
            :model-value="state(results)"
            :disabled="blocked || !editable(results).length"
            @update:model-value="set(results, $event === true)"
          />
        </div>
        <div data-slot="actions" :class="ui.actions({ class: props.b24ui?.actions })">
          <template v-if="props.mode === 'filter'">
            <B24Button
              data-slot="apply"
              label="Применить"
              size="lg"
              color="air-secondary"
              :disabled="blocked"
              @click="apply"
            />
            <B24Button data-slot="cancel" label="Отменить" size="lg" color="air-tertiary-no-accent" @click="cancel" />
          </template>
          <template v-else>
            <B24Button
              data-slot="apply"
              label="Применить"
              size="lg"
              color="air-primary"
              :disabled="blocked"
              @click="apply"
            />
            <B24Button data-slot="cancel" label="Отмена" size="lg" color="air-tertiary-no-accent" @click="cancel" />
          </template>
        </div>
        <B24Button
          v-if="!props.error && !props.loading && catalog.length"
          :disabled="blocked"
          :icon="builtInIcons.undo"
          data-slot="reset"
          :class="ui.reset({ class: props.b24ui?.reset })"
          size="sm"
          color="air-tertiary-no-accent"
          label="По умолчанию"
          @click="resetSelection(true)"
        />
      </div>
    </template>
  </B24Modal>
</template>
