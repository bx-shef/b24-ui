<script setup lang="ts">
import type { EntityOption, EntityProvider, FieldKey, FieldSchema, FilterExpression, FilterGroup, FilterPreset, FilterSchema, FilterSnapshot, Query } from '../../../../src/runtime/types/filter'
import { createFilterLoader } from '../../../../src/runtime/utils/filter-page'
import { createPresetStore } from '../../../../src/runtime/utils/presetStore'
import { periodBounds } from '../../../../src/runtime/utils/filterPeriod'
import { dealScope, demoSdk, demoSource } from '../qa590/demo'
import { createCrmSource } from '../qa590/source'
import { mockRest, matchingIds, displayTitle } from '../qa590/mock.mjs'
import FieldExample from '../qa590/FieldExample.vue'

definePageMeta({ alias: '/components/filter-field' })
const route = useRoute()
const editors = computed(() => route.path === '/components/filter-field')
const companyScope = { ...dealScope, dataset: 'crm.company' }
const scope = shallowRef(dealScope)
const deals = computed(() => scope.value.dataset === dealScope.dataset)
const title = computed(() => deals.value ? 'Сделки' : 'Компании')
const columns = computed(() => [
  { accessorKey: 'id', header: 'ID' },
  { accessorKey: 'title', header: deals.value ? 'Сделка' : 'Компания' },
  ...(deals.value ? [{ accessorKey: 'stageId', header: 'Стадия' }, { accessorKey: 'assignedById', header: 'Ответственный' }, { accessorKey: 'opportunity', header: 'Сумма' }] : [])
].map(column => ({ ...column, enableSorting: true })))
const ownerKey = 'crm.deal.assignedById'
const companyFields: FieldKey[] = ['crm.company.title', 'crm.company.companyType', 'crm.company.industry', 'crm.company.createdTime', 'crm.company.id']
const dealFields: FieldKey[] = [ownerKey, 'crm.deal.opportunity', 'crm.deal.UF_CRM_QA_DATE', 'crm.deal.stageId', 'crm.deal.UF_CRM_QA_FLAG']
const defaults = computed<FilterSnapshot>(() => ({
  applied: { logic: 'and', conditions: [] }, summary: { tokens: [] }, visibleFields: deals.value ? dealFields : companyFields
}))
const applied = shallowRef(defaults.value)
const layouts = new Map<string, FieldKey[]>()
function layoutKey() {
  const { memberId, install, user, context, dataset, revision } = scope.value
  return 'qa590.fields.' + JSON.stringify([memberId, install, user, context, dataset, revision])
}
function saveLayout(keys: FieldKey[]) {
  if (editing.value || applied.value.presetId) return
  const key = layoutKey()
  layouts.set(key, [...keys])
  try {
    sessionStorage.setItem(key, JSON.stringify(keys))
  } catch {
    // The in-memory layout still works when browser storage is unavailable.
  }
}
function restoreLayout(snapshot: FilterSnapshot) {
  if (snapshot.presetId) return snapshot
  const key = layoutKey()
  try {
    const keys = layouts.get(key) ?? JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (Array.isArray(keys) && keys.every(k => typeof k === 'string' && k.startsWith(scope.value.dataset + '.'))) {
      return { ...snapshot, visibleFields: [...new Set<FieldKey>(keys)] }
    }
  } catch {
    // Ignore malformed storage.
  }
  return snapshot
}
const fields = shallowRef<FieldSchema[]>([])
function groupName(name: string) {
  if (!deals.value || ['companyName', 'companyIndustry'].includes(name)) return 'Компания'
  if (['contactName', 'contactPost'].includes(name)) return 'Контакт'
  return name.startsWith('activity') ? 'Дело' : 'Сделка'
}
const catalog = computed(() => fields.value.filter(f => f.operators.length).map(f => ({ ...f, group: groupName(f.name) })))
const sorting = shallowRef<{ id: string, desc: boolean }[]>([])
const pagination = shallowRef({ pageIndex: 0, pageSize: 10 })
const mode = ref('normal')
const companies = computed(() => createCrmSource(demoSdk(mockRest({
  search: applied.value.search, latency: 120, aggregate: mode.value !== 'unknown', fault: mode.value === 'denied' ? '403' : undefined
})), {
  entity: 4, scope: companyScope, baseScope: { logic: 'and', conditions: [] },
  permissions: () => ({ filterable: true, sortable: true, displayable: true, editable: false }),
  operators: () => ['=', '>', '>=', '<', '<=']
}))
const dealProvider = computed(() => demoSource(mode.value, applied.value.search))
const source = computed(() => deals.value ? dealProvider.value : companies.value)
const loader = computed(() => createFilterLoader(source.value))
const query = computed<Query>(() => ({
  scope: scope.value, applied: applied.value.applied,
  select: deals.value ? ['crm.deal.title', 'crm.deal.stageId', ownerKey, 'crm.deal.opportunity'] : ['crm.company.title'],
  sorting: sorting.value.map(item => ({ id: `${scope.value.dataset}.${item.id}` as FieldKey, desc: item.desc })), ...pagination.value
}))
const schema = computed<FilterSchema>(() => ({ version: 1, datasetId: scope.value.dataset, revision: scope.value.revision, fields: fields.value }))
const sources = [{ value: dealScope.dataset, label: 'Сделки' }, { value: companyScope.dataset, label: 'Компании' }]
const states = new Map<string, { snapshot: FilterSnapshot, order: typeof sorting.value, page: typeof pagination.value }>()
function switchSource(dataset: string) {
  if (dataset === scope.value.dataset) return
  states.set(scope.value.dataset, { snapshot: applied.value, order: sorting.value, page: pagination.value })
  const state = states.get(dataset)
  fields.value = []
  scope.value = dataset === dealScope.dataset ? dealScope : companyScope
  sorting.value = state?.order ?? []
  apply(restoreLayout(state?.snapshot ?? defaults.value))
  if (state) pagination.value = state.page
}
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' })
const stageGroups = { P: 'В работе', S: 'Выиграна', F: 'Проиграна' }
const labels: Record<string, string> = {
  NEW: 'Новая', PREPARATION: 'Подготовка', PREPAYMENT_INVOICE: 'Счёт на предоплату',
  EXECUTING: 'В работе', FINAL_INVOICE: 'Финальный счёт', WON: 'Выиграна', LOSE: 'Проиграна'
}

const owners: EntityOption[] = Array.from({ length: 61 }, (_, i) => ({
  entityType: 'user', id: i + 1, label: ['Анна', 'Борис', 'Вера'][i] ?? 'Сотрудник ' + (i + 1)
}))
const directory = new Map<string, EntityOption[]>([
  [ownerKey, owners], ['crm.deal.createdBy', owners], ['crm.deal.updatedBy', owners],
  ['crm.deal.contactId', Array.from({ length: 59 }, (_, i) => ({ entityType: 'contact', id: i + 1, label: 'Контакт ' + (i + 1) }))],
  ['crm.deal.companyId', ['Компания А', 'Компания Б'].map((label, i) => ({ entityType: 'company', id: i + 1, label }))]
])
const employees: EntityProvider = {
  async listEntities(key, input, signal) {
    signal.throwIfAborted()
    const list = directory.get(key)
    if (!list || input.scope.dataset !== dealScope.dataset) throw new Error('Недоступное поле')
    return { items: list.filter(item => item.label.toLowerCase().includes(input.search.toLowerCase())), more: false }
  }
}
function decorate(list: FieldSchema[]): FieldSchema[] {
  return list.map((field): FieldSchema => {
    const options = directory.get(field.key)
    if (options) return {
      ...field, type: 'entity', entityType: options[0]!.entityType, operators: ['in'],
      validation: { allowAll: false },
      options: options.map(({ entityType, id, label }) => ({ label, value: { entityType, id } }))
    }
    if (field.name === 'companyType') return { ...field, type: 'enum', operators: ['in'], options: [{ label: 'Клиент', value: 'CUSTOMER' }, { label: 'Поставщик', value: 'SUPPLIER' }] }
    if (field.name === 'stageId' || field.name === 'stageSemanticId') {
      const entries = field.name === 'stageId' ? labels : stageGroups
      return { ...field, type: 'enum', operators: ['in'], options: Object.entries(entries).map(([value, label]) => ({ label, value })) }
    }
    if (field.operators.length && field.name !== 'id' && field.name !== 'categoryId') return { ...field, operators: [...field.operators, 'empty', 'filled'] }
    return field
  })
}

// Keep edits in this page instance. No portal or browser storage is touched.
const personalScope = computed(() => ({ ...scope.value, kind: 'personal' as const }))
const stages = [
  ['NEW', 'Сделки в работе'], ['WON', 'Выигранные сделки'], ['LOSE', 'Проигранные сделки']
] as const
const dealInitial: FilterPreset[] = stages.map(([stage, name]) => ({
  version: 1, id: stage, name, revision: 1, scope: { ...dealScope, kind: 'personal' },
  permissions: { edit: true, delete: true }, visibleFields: [...dealFields, 'crm.deal.stageSemanticId'],
  applied: { logic: 'and', conditions: [{ field: 'crm.deal.stageSemanticId', operator: 'in', value: [stage === 'NEW' ? 'P' : stage === 'WON' ? 'S' : 'F'] }] }
}))
const companyInitial: FilterPreset[] = [['CUSTOMER', 'Клиенты'], ['SUPPLIER', 'Поставщики']].map(([id, name]) => ({
  version: 1, id: id!, name: name!, revision: 1, scope: { ...companyScope, kind: 'personal' },
  permissions: { edit: true, delete: true }, visibleFields: companyFields,
  applied: { logic: 'and', conditions: [{ field: 'crm.company.companyType', operator: 'in', value: [id!] }] }
}))
dealInitial.push({
  version: 1, id: 'large', name: 'Крупные сделки', revision: 1, scope: { ...dealScope, kind: 'personal' },
  visibleFields: dealFields, pinned: true, permissions: { edit: true, delete: true },
  applied: { logic: 'and', conditions: [{ field: 'crm.deal.opportunity', operator: '>=', value: 1000 }] }
})
const initial = computed(() => deals.value ? dealInitial : companyInitial)
const personalByDataset = shallowRef<Record<string, FilterPreset[]>>({})
const presets = computed(() => personalByDataset.value[scope.value.dataset] ?? initial.value)
const saved = shallowRef<FilterPreset>()
const saving = ref(false)
const presetError = ref('')
const editing = shallowRef<{ preset: FilterPreset, previous: FilterSnapshot }>()
const editName = ref('')
const names = new Set(['Мой фильтр', 'Проверка', 'Крупные сделки', ...[...dealInitial, ...companyInitial].map(p => p.name)])
const memory = new Map<string, string>()
function presetStore() {
  const key = scope.value.dataset
  return createPresetStore({
    scope: scope.value, schema: schema.value, initialPersonal: initial.value,
    titles: [...names],
    storage: { getItem: () => memory.get(key) ?? null, setItem: (_, value) => { memory.set(key, value) } },
    allow: ({ field, value }) => {
      if (value === null) return true
      if (field === 'crm.company.companyType') return Array.isArray(value) && value.every(id => id === 'CUSTOMER' || id === 'SUPPLIER')
      if (field === 'crm.deal.stageId' || field === 'crm.deal.stageSemanticId') {
        const entries = field === 'crm.deal.stageId' ? labels : stageGroups
        return Array.isArray(value) && value.every(id => typeof id === 'string' && Object.hasOwn(entries, id))
      }
      if (directory.has(field)) return (Array.isArray(value) ? value : [value]).every(v => v && typeof v === 'object' && 'id' in v && directory.get(field)?.some(o => o.id === v.id && o.entityType === v.entityType))
      if (value && typeof value === 'object' && 'period' in value) return !!periodBounds(value, 'ru-RU', new Date())
      if (typeof value === 'string') return true
      return typeof value === 'boolean' || Number.isFinite(value)
    }
  })
}
async function editPresets(change?: (store: ReturnType<typeof presetStore>) => Promise<unknown>) {
  if (saving.value) return
  saving.value = true
  presetError.value = ''
  try {
    const store = presetStore()
    const owner = personalScope.value
    await change?.(store)
    const items = await store.list(owner, new AbortController().signal)
    personalByDataset.value = { ...personalByDataset.value, [owner.dataset]: items }
    if (owner.dataset !== scope.value.dataset) return
    saved.value = items.find(item => item.id === saved.value?.id)
  } catch {
    presetError.value = 'Проверьте название и условия.'
  } finally {
    saving.value = false
  }
}
function movePreset(preset: FilterPreset, index: number) {
  void editPresets(store => store.layout(presets.value, { id: preset.id, index }))
}
async function removePreset(preset: FilterPreset, draft: FilterSnapshot, detach: () => void) {
  if (saving.value) return
  await editPresets(store => store.remove(preset.scope, preset.id, preset.revision))
  if (presetError.value || scope.value.dataset !== preset.scope.dataset) return
  if (applied.value.presetId === preset.id) {
    const { applied: group, summary, visibleFields, search } = applied.value
    apply({
      applied: { logic: 'and', conditions: group.conditions.slice(1) },
      summary: { tokens: summary.tokens.filter(t => t.kind !== 'preset') },
      visibleFields, search
    })
  } else if (draft.presetId === preset.id) detach()
}
function savePreset(preset: FilterPreset, revision: number) {
  names.add(preset.name)
  void editPresets(store => store.save(preset, revision))
}
function startEdit(preset: FilterPreset, draft: FilterSnapshot, replace: (snapshot: FilterSnapshot) => void) {
  editing.value = { preset, previous: draft }
  editName.value = preset.name
  replace({ visibleFields: preset.visibleFields, applied: preset.applied, summary: { tokens: [] } })
}
function stopEdit(replace: (snapshot: FilterSnapshot) => void) {
  if (editing.value) replace(editing.value.previous)
  editing.value = undefined
  presetError.value = ''
}
async function updatePreset(draft: FilterSnapshot, select: (p: FilterPreset) => void) {
  const original = editing.value?.preset
  const name = editName.value.trim()
  if (!original || !name || saving.value) return
  if (!original.permissions.edit) return
  names.add(name)
  await editPresets(store => store.save({
    ...original, name, applied: draft.applied, visibleFields: draft.visibleFields
  }, original.revision))
  if (presetError.value || editing.value?.preset !== original) return
  const updated = presets.value.find(p => p.id === original.id)
  if (updated) selectPreset(updated, select)
  editing.value = undefined
}
function selectPreset(preset: FilterPreset, select: (item: FilterPreset) => void) {
  saved.value = preset
  select(preset)
}
function cancelPreset() {
  editing.value = undefined
  presetError.value = ''
  saved.value = presets.value.find(item => item.id === applied.value.presetId)
}

const data = shallowRef<Record<string, unknown>[]>([])
const count = ref<string | null>(null)
const error = ref('')
const loading = ref(true)
const end = ref(false)
const retry = ref(0)
// Resolve relative periods once, before loading either leg of the request.
function resolveConditions(group: FilterGroup, now: Date): FilterGroup {
  if (!group.conditions.length && group.logic !== 'and') throw new RangeError('Пустая группа ИЛИ')
  return {
    logic: group.logic,
    conditions: group.conditions.filter((item) => {
      if (!('conditions' in item) || item.conditions.length) return true
      if (item.logic !== 'and' || group.logic !== 'and') throw new RangeError('Недопустимая группа')
      return false
    }).map((item): FilterExpression => {
      if ('conditions' in item) return resolveConditions(item, now)
      const { field, value } = item
      if (item.operator === 'empty' || item.operator === 'filled') {
        const ids = matchingIds(field, item.operator)
        return { logic: 'or', conditions: (ids.length ? ids : [-1]).map(id => ({ field: `${scope.value.dataset}.id`, operator: '=', value: id })) }
      }
      if ((field === 'crm.company.companyType' || field === 'crm.deal.stageId' || field === 'crm.deal.stageSemanticId') && item.operator === 'in' && Array.isArray(value)) {
        return { logic: 'or', conditions: value.map(id => ({ field, operator: '=', value: id })) }
      }
      const options = directory.get(field)
      if (options) {
        const values = Array.isArray(value) ? value : [value]
        return { logic: 'or', conditions: values.map((v) => {
          if (!v || typeof v !== 'object' || !('id' in v) || !options.some(o => o.id === v.id && o.entityType === v.entityType)) throw new RangeError('Проверьте выбор')
          return { field, operator: '=', value: Number(v.id) }
        }) }
      }
      if (item.operator !== '=' || !value || typeof value !== 'object' || !('period' in value)) return item
      const bounds = periodBounds(value, 'ru-RU', now)
      if (!bounds) throw new RangeError('Выберите период')
      const { from, to } = bounds
      return { logic: 'and', conditions: [{ field, operator: '>=', value: from }, { field, operator: '<', value: to }] }
    })
  }
}

function resetPage() {
  pagination.value = { ...pagination.value, pageIndex: 0 }
  end.value = false
}
function apply(snapshot: FilterSnapshot) {
  applied.value = snapshot
  cancelPreset()
  resetPage()
}
function sort(id: string) {
  const active = sorting.value[0]
  sorting.value = active?.id === id && active.desc ? [] : [{ id, desc: active?.id === id }]
}
watch([sorting, mode], resetPage, { flush: 'sync' })
onMounted(() => {
  applied.value = restoreLayout(applied.value)
  watch([applied, sorting, pagination, loader, retry, editors], async (_, __, cleanup) => {
    if (editors.value) return
    const current = loader.value
    const controller = new AbortController()
    const provider = source.value
    cleanup(() => {
      controller.abort()
      current.cancel()
    })
    loading.value = true
    error.value = ''
    if (!fields.value.length) {
      data.value = []
      count.value = null
    }
    let expression: FilterGroup
    try {
      expression = resolveConditions(applied.value.applied, new Date())
    } catch {
      error.value = 'Проверьте условия фильтра'
      loading.value = false
      return
    }
    const result = await current.load({ ...query.value, applied: expression })
    if (controller.signal.aborted) return
    if (result.status === 'cancelled') {
      loading.value = false
      return
    }
    if (result.status === 'success') {
      const metadata = await provider.getSchema(scope.value.dataset, controller.signal)
      if (controller.signal.aborted) return
      fields.value = decorate(metadata.fields)
      if (!result.data.items.length && query.value.pageIndex > 0) {
        end.value = true
        move(-1, true)
        return
      }
      data.value = result.data.items
      count.value = result.data.count
    } else if (result.status === 'error') {
      fields.value = []
      error.value = result.error.code === 'forbidden' ? (deals.value ? 'Нет доступа к сделкам' : 'Нет доступа к компаниям') : 'Не удалось загрузить данные'
    }
    loading.value = false
  }, { immediate: true })
})
const hasNext = computed(() => count.value === null
  ? !end.value && data.value.length === pagination.value.pageSize
  : BigInt(count.value) > BigInt(pagination.value.pageIndex + 1) * BigInt(pagination.value.pageSize))
function move(delta: number, last = false) {
  end.value = last
  pagination.value = { ...pagination.value, pageIndex: pagination.value.pageIndex + delta }
}
</script>

<template>
  <FieldExample v-if="editors" />
  <section v-else data-crm class="mb-auto mt-4 w-full max-w-6xl min-w-0" :aria-label="title">
    <div class="flex items-center gap-3 p-5">
      <h1 class="sr-only">{{ title }}</h1>
      <B24Select
        aria-label="Раздел CRM"
        :items="sources"
        :model-value="scope.dataset"
        class="w-full"
        :b24ui="{ root: 'w-44 min-w-0 max-w-[calc(100%-4rem)] shrink-0' }"
        :disabled="saving"
        @update:model-value="switchSource"
      />
      <div v-if="fields.length" class="min-w-0 flex-1">
        <B24FilterPanel
          :key="JSON.stringify([scope.memberId, scope.install, scope.user, scope.context, scope.dataset, scope.revision, mode])"
          inline-preset
          :model-value="applied"
          :defaults="defaults"
          :fields="fields"
          :persisted-preset="saved"
          :loading="saving"
          :error="presetError"
          @update:visible-fields="saveLayout"
          @apply="apply"
          @cancel="cancelPreset"
        >
          <template #presets="{ draft, select, replace, invalid, persistedPreset, detachPreset }">
            <div class="flex min-h-full flex-col">
              <div v-if="editing" class="flex flex-col gap-3">
                <B24Input v-model="editName" aria-label="Название фильтра" placeholder="Название фильтра" :disabled="saving" />
                <div class="flex flex-wrap gap-1">
                  <B24Button
                    label="Сохранить"
                    color="air-primary"
                    :loading="saving"
                    :disabled="!editName.trim() || invalid"
                    @click="updatePreset(draft, select)"
                  />
                  <B24Button label="Отменить" color="air-tertiary-no-accent" :disabled="saving" @click="stopEdit(replace)" />
                </div>
              </div>
              <B24PresetList
                v-else
                class="flex-1"
                :items="presets"
                :edit-preset="p => startEdit(p, draft, replace)"
                :scope="personalScope"
                :draft="draft"
                :persisted-preset="persistedPreset"
                :loading="saving"
                :error="presetError"
                @select="selectPreset($event, select)"
                @save="savePreset"
                @remove="p => removePreset(p, draft, detachPreset)"
                @move="movePreset"
                @restore="editPresets(store => store.layout(presets))"
                @reload="editPresets()"
              />
            </div>
          </template>
          <template #field="{ field, condition, update, invalid }">
            <B24FilterField
              :field="field"
              :model-value="condition"
              timezone="Europe/Minsk"
              @update:model-value="update"
              @invalid="invalid"
            >
              <template #entity="{ value, multiple, update: setEntities }">
                <B24EntitySelector
                  :field="field"
                  :scope="scope"
                  :provider="employees"
                  :multiple="multiple"
                  :model-value="value"
                  @update:model-value="setEntities"
                  @invalid="invalid"
                />
              </template>
            </B24FilterField>
          </template>
          <template #catalog="{ visibleFields, setFields }">
            <B24FieldCatalogDialog
              live
              mode="filter"
              :fields="catalog"
              :model-value="visibleFields"
              :defaults="defaults.visibleFields"
              @update:model-value="setFields"
            >
              <B24Button label="Добавить поле" size="sm" color="air-tertiary-accent" />
            </B24FieldCatalogDialog>
          </template>
        </B24FilterPanel>
      </div>
    </div>
    <div v-if="error" role="alert" class="p-5 flex items-center gap-2 flex-wrap">
      <span>{{ error }}</span>
      <B24Button label="Повторить" @click="retry++" />
    </div>
    <template v-else>
      <B24Table
        v-model:sorting="sorting"
        v-model:pagination="pagination"
        :data="data"
        :columns="columns"
        :loading="loading"
        :get-row-id="row => scope.dataset + ':' + row.id"
        :column-filters-options="{ manualFiltering: true }"
        :sorting-options="{ manualSorting: true }"
        :pagination-options="{ manualPagination: true, pageCount: -1 }"
        :empty="deals ? 'Сделок не найдено' : 'Компаний не найдено'"
        class="w-full overflow-x-auto"
      >
        <template v-for="col in columns" :key="col.accessorKey" #[`${col.accessorKey}-header`]>
          <button type="button" class="relative cursor-pointer pe-4 hover:text-blue-600" @click="sort(col.accessorKey)">
            {{ col.header }}
            <B24Icon
              v-if="sorting[0]?.id === col.accessorKey"
              :name="sorting[0].desc ? 'i-bx24-outline-chevron-down-l' : 'i-bx24-outline-chevron-top-l'"
              class="absolute end-0 top-1/2 size-3.5 -translate-y-1/2"
              aria-hidden="true"
            />
          </button>
        </template>
        <template #title-cell="{ row }">
          <strong>{{ displayTitle(row.original.title) }}</strong>
        </template>
        <template #assignedById-cell="{ row }">
          {{ owners[Number(row.original.assignedById) - 1]?.label }}
        </template>
        <template #stageId-cell="{ row }">
          <span :data-stage="row.original.stageId">{{ labels[String(row.original.stageId)] }}</span>
        </template>
        <template #opportunity-cell="{ row }">
          {{ row.original.opportunity == null ? '—' : money.format(Number(row.original.opportunity)) }}
        </template>
        <template #loading>
          Загрузка…
        </template>
      </B24Table>
      <footer class="flex items-center justify-between gap-3 flex-wrap p-4">
        <span aria-live="polite">{{ count === null ? title : 'Всего ' + count }}</span>
        <B24Pagination
          v-if="hasNext || pagination.pageIndex > 0"
          :page="pagination.pageIndex + 1"
          :items-per-page="pagination.pageSize"
          :total="count === null ? pagination.pageIndex * pagination.pageSize + data.length + Number(hasNext) : Number(count)"
          :disabled="loading"
          size="sm"
          show-edges
          :sibling-count="1"
          @update:page="move($event - pagination.pageIndex - 1)"
        />
        <label class="flex items-center gap-2">На странице
          <B24Select :model-value="pagination.pageSize" :items="[10, 20, 50]" size="sm" @update:model-value="pagination = { pageIndex: 0, pageSize: $event }" />
        </label>
      </footer>
    </template>
    <div v-if="route.query.qa" class="space-y-2 border-t border-muted p-3">
      <p class="text-sm text-description">
        Поиск по словам. Личные фильтры доступны до перезагрузки страницы.
      </p>

      <div class="flex flex-wrap gap-2">
        <B24Button
          v-for="item in [{ id: 'normal', label: 'Со счётчиком' }, { id: 'unknown', label: 'Без счётчика' }, { id: 'denied', label: 'Отказ 403' }]"
          :key="item.id"
          :label="item.label"
          :aria-pressed="mode === item.id"
          :color="mode === item.id ? 'air-primary' : 'air-secondary'"
          @click="mode = item.id"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
[data-crm] {
  --surface: #fff;
  --header: #f5f8fb;
  --line: #e6ecf2;
  --ink: #26364b;
  --muted: #53657b;
  --hover: #f5faff;
  background: var(--surface);
  color: var(--ink);
  border-radius: 16px;
  box-shadow: 0 4px 18px #223d5710;
}
:global(html.light body:has([data-crm])) { background: #edf2f7; }
:global(html.dark body:has([data-crm])) { background: #10151c; }
:global(html:is(.edge-dark, .dark) [data-crm]) {
  --surface: #202936;
  --header: #2a3545;
  --line: #394558;
  --ink: #eff5ff;
  --muted: #c0ccdb;
  --hover: #303f53;
}
[data-crm] :deep(th) { background: var(--header); color: var(--muted); font-weight: 500; }
[data-crm] :deep(td) { color: var(--ink); padding-block: 12px; }
[data-crm] :deep(td), [data-crm] :deep(th), footer { border-color: var(--line); font-variant-numeric: tabular-nums; }
[data-crm] :deep(tr:hover td) { background: var(--hover); }
[data-crm] :deep(td:first-child) { color: var(--muted); width: 9%; }
[data-crm] :deep(td:nth-child(5)), [data-crm] :deep(th:nth-child(5)) { text-align: right; }
footer { border-top: 1px solid var(--line); font-size: 14px; color: var(--muted); }
[data-stage] { display: inline-block; border-radius: 6px; padding: 3px 10px; color: #145ca5; background: #e6f2ff; }
[data-stage=WON] { color: #16734a; background: #e1f7eb; }
[data-stage=LOSE] { color: #a33845; background: #ffebef; }
</style>
