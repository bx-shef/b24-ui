<script setup lang="ts">
import type { EntityOption, EntityProvider, FieldKey, FieldSchema, FilterExpression, FilterGroup, FilterPreset, FilterSchema, FilterSnapshot, Query } from '../../../../src/runtime/types/filter'
import { createFilterLoader } from '../../../../src/runtime/utils/filter-page'
import { createPresetStore } from '../../../../src/runtime/utils/presetStore'
import { periodBounds } from '../../../../src/runtime/utils/filterPeriod'
import { dealScope, demoSdk, demoSource } from '../qa590/demo'
import { createCrmSource } from '../qa590/source'
import { mockRest, matchingIds } from '../qa590/mock.mjs'
import FieldExample from '../qa590/FieldExample.vue'

definePageMeta({ alias: '/components/filter-field', colorMode: 'light' })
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
])
const ownerKey = 'crm.deal.assignedById'
const dealFields: FieldKey[] = [ownerKey, 'crm.deal.opportunity', 'crm.deal.UF_CRM_QA_DATE', 'crm.deal.stageId', 'crm.deal.UF_CRM_QA_FLAG']
const defaults = computed<FilterSnapshot>(() => ({
  applied: { logic: 'and', conditions: [] }, summary: { tokens: [] }, visibleFields: deals.value ? dealFields : ['crm.company.id']
}))
const applied = shallowRef(defaults.value)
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
  latency: 120, aggregate: mode.value !== 'unknown', fault: mode.value === 'denied' ? '403' : undefined
})), {
  entity: 4, scope: companyScope, baseScope: { logic: 'and', conditions: [] },
  permissions: () => ({ filterable: true, sortable: true, displayable: true, editable: false }),
  operators: () => ['=', '>', '>=', '<', '<=']
}))
const dealProvider = computed(() => demoSource(mode.value))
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
  apply(state?.snapshot ?? defaults.value)
  if (state) pagination.value = state.page
}
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' })
const labels: Record<string, string> = { NEW: 'В работе', WON: 'Выиграна', LOSE: 'Проиграна' }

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
    if (field.name === 'stageId') return { ...field, type: 'enum', operators: ['='], options: Object.entries(labels).map(([value, label]) => ({ label, value })) }
    if (field.operators.length && field.name !== 'id' && field.name !== 'categoryId') return { ...field, operators: [...field.operators, 'empty', 'filled'] }
    return field
  })
}

// Keep edits in this page instance. No portal or browser storage is touched.
const personalScope = { ...dealScope, kind: 'personal' as const }
const stages = [
  ['NEW', 'Сделки в работе'], ['WON', 'Выигранные сделки'], ['LOSE', 'Проигранные сделки']
] as const
const system: FilterPreset[] = stages.map(([stage, name]) => ({
  version: 1, id: stage, name, revision: 1, scope: { ...dealScope, kind: 'system' },
  permissions: { edit: false, delete: false }, visibleFields: dealFields,
  applied: { logic: 'and', conditions: [{ field: 'crm.deal.stageId', operator: '=', value: stage }] }
}))
const personal = shallowRef<FilterPreset[]>([])
const saved = shallowRef<FilterPreset>()
const saving = ref(false)
const presetError = ref('')
const editing = shallowRef<{ preset: FilterPreset, previous: FilterSnapshot }>()
const editName = ref('')
const names = new Set(['Мой фильтр', 'Проверка', 'Крупные сделки', ...system.map(p => p.name)])
const presets = computed(() => [
  ...system.map((p) => {
    const custom = personal.value.find(item => item.id === 'system-' + p.id)
    return custom ? { ...p, name: custom.name, revision: custom.revision, applied: custom.applied, visibleFields: custom.visibleFields } : p
  }),
  ...personal.value.filter(p => !p.id.startsWith('system-'))
])
let memory: string | null = null
function presetStore() {
  return createPresetStore({
    scope: dealScope, schema: schema.value, catalog: system,
    titles: [...names],
    storage: { getItem: () => memory, setItem: (_, value) => { memory = value } },
    allow: ({ field, value }) => {
      if (value === null) return true
      if (field === 'crm.deal.stageId') return ['NEW', 'WON', 'LOSE'].includes(String(value))
      if (directory.has(field)) return (Array.isArray(value) ? value : [value]).every(v => v && typeof v === 'object' && 'id' in v && directory.get(field)?.some(o => o.id === v.id && o.entityType === v.entityType))
      if (value && typeof value === 'object' && 'period' in value) return !!periodBounds(value, 'ru-RU', new Date())
      if (typeof value === 'string') return field !== 'crm.deal.title'
      return typeof value === 'boolean' || Number.isFinite(value)
    }
  })
}
async function editPresets(change?: (store: ReturnType<typeof presetStore>) => Promise<unknown>) {
  if (saving.value || !deals.value) return
  saving.value = true
  presetError.value = ''
  try {
    const store = presetStore()
    await change?.(store)
    const items = await store.list(personalScope, new AbortController().signal)
    personal.value = items
    saved.value = items.find(item => item.id === saved.value?.id)
  } catch {
    presetError.value = 'Проверьте название и условия. Текст поиска не сохраняется.'
  } finally {
    saving.value = false
  }
}
function movePreset(preset: FilterPreset, index: number) {
  const target = personal.value.filter(item => !item.id.startsWith('system-'))[index]
  if (target) void editPresets(store => store.layout(personal.value, { id: preset.id, index: personal.value.indexOf(target) }))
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
  const catalog = original.scope.kind === 'system'
  const id = catalog ? 'system-' + original.id : original.id
  const existing = personal.value.find(p => p.id === id)
  const revision = existing?.revision ?? 0
  if ((!catalog && !original.permissions.edit) || (existing && original.revision !== revision)) return
  names.add(name)
  await editPresets(store => store.save({
    ...original, id, name, revision, scope: personalScope,
    permissions: { edit: true, delete: catalog ? false : original.permissions.delete },
    applied: draft.applied, visibleFields: draft.visibleFields
  }, revision))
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
  saved.value = deals.value ? presets.value.find(item => item.id === applied.value.presetId) : undefined
}

const data = shallowRef<Record<string, unknown>[]>([])
const count = ref<string | null>(null)
const error = ref('')
const loading = ref(true)
const end = ref(false)
const retry = ref(0)
// Resolve relative periods once, before loading either leg of the request.
function resolveConditions(group: FilterGroup, now: Date): FilterGroup {
  return {
    logic: group.logic,
    conditions: group.conditions.filter(item => !('conditions' in item) || item.conditions.length).map((item): FilterExpression => {
      if ('conditions' in item) return resolveConditions(item, now)
      const { field, value } = item
      if (item.operator === 'empty' || item.operator === 'filled') {
        const ids = matchingIds(field, item.operator)
        return { logic: 'or', conditions: (ids.length ? ids : [-1]).map(id => ({ field: `${scope.value.dataset}.id`, operator: '=', value: id })) }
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
  sorting.value = [{ id, desc: sorting.value[0]?.id === id && !sorting.value[0].desc }]
}
watch([sorting, mode], resetPage, { flush: 'sync' })
onMounted(() => {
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
      if (deals.value && memory === null && !saving.value) {
        savePreset({
          version: 1, id: 'large', name: 'Крупные сделки', revision: 0, scope: personalScope,
          visibleFields: dealFields, pinned: true, permissions: { edit: true, delete: true },
          applied: { logic: 'and', conditions: [{ field: 'crm.deal.opportunity', operator: '>=', value: 1000 }] }
        }, 0)
      }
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
  <section v-else data-crm class="light mb-auto mt-4 w-full max-w-6xl min-w-0" :aria-label="title">
    <div class="flex flex-wrap items-center gap-3 p-5">
      <h1 class="sr-only">{{ title }}</h1>
      <B24Select
        aria-label="Раздел CRM"
        :items="sources"
        :model-value="scope.dataset"
        class="w-44"
        :disabled="saving"
        @update:model-value="switchSource"
      />
      <div v-if="fields.length" class="min-w-0 flex-[1_1_18rem]">
        <B24FilterPanel
          :key="JSON.stringify([scope.memberId, scope.install, scope.user, scope.context, scope.dataset, scope.revision, mode])"
          :model-value="applied"
          :defaults="defaults"
          :fields="fields"
          :search-field="deals ? 'crm.deal.title' : 'crm.company.title'"
          search-operator="="
          :persisted-preset="saved"
          :loading="saving"
          :error="presetError"
          @apply="apply"
          @cancel="cancelPreset"
        >
          <template v-if="deals" #presets="{ draft, select, replace, invalid, persistedPreset }">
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
                @remove="p => editPresets(store => store.remove(p.scope, p.id, p.revision))"
                @move="movePreset"
                @restore="editPresets(store => store.layout(personal))"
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
            <B24FieldCatalogDialog mode="filter" :fields="catalog" :model-value="visibleFields" :defaults="defaults.visibleFields" @update:model-value="setFields">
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
          <button type="button" class="cursor-pointer hover:text-blue-600" @click="sort(col.accessorKey)">
            {{ col.header }} {{ sorting[0]?.id === col.accessorKey ? sorting[0].desc ? '↓' : '↑' : '↕' }}
          </button>
        </template>
        <template #title-cell="{ row }">
          <strong>{{ row.original.title || 'Без названия' }}</strong>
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
        Поиск по точному названию. Личные фильтры доступны до перезагрузки страницы.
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
[data-crm] { background: white; color: #27364b; border-radius: 16px; box-shadow: 0 4px 18px #223d5710; }
[data-crm] :deep(th) { background: #f5f8fb; color: #52647a; font-weight: 500; }
[data-crm] :deep(td) { color: #26364b; padding-block: 12px; }
[data-crm] :deep(td), [data-crm] :deep(th), footer { border-color: #e6ecf2; font-variant-numeric: tabular-nums; }
[data-crm] :deep(tr:hover td) { background: #f5faff; }
[data-crm] :deep(td:first-child) { color: #64758b; width: 9%; }
[data-crm] :deep(td:nth-child(5)), [data-crm] :deep(th:nth-child(5)) { text-align: right; }
footer { border-top: 1px solid #e6ecf2; font-size: 14px; color: #53657b; }
[data-stage] { display: inline-block; border-radius: 6px; padding: 3px 10px; color: #145ca5; background: #e6f2ff; }
[data-stage=WON] { color: #16734a; background: #e1f7eb; }
[data-stage=LOSE] { color: #a33845; background: #ffebef; }
:global(body:has([data-crm])) { --air-theme-bg-image: none; --air-theme-bg-image-blurred: none; --air-theme-bg-color: #edf2f7; background: #edf2f7 !important; }
</style>
