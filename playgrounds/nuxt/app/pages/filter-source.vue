<script setup lang="ts">
import type { DatasetProvider, EntityOption, EntityProvider, FieldKey, FieldSchema, FilterExpression, FilterGroup, FilterPreset, FilterSchema, FilterSnapshot, Query } from '../../../../src/runtime/types/filter'
import { createFilterLoader } from '../../../../src/runtime/utils/filter-page'
import { createPresetStore } from '../../../../src/runtime/utils/presetStore'
import { periodBounds } from '../../../../src/runtime/utils/filterPeriod'
import { dealScope, demoSdk, demoSource } from '../qa590/demo'
import { createCrmSource } from '../qa590/source'
import { mockRest } from '../qa590/mock.mjs'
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
  ...(deals.value ? [{ accessorKey: 'opportunity', header: 'Сумма' }] : [])
])
const ownerKey = 'crm.deal.assignedById'
const dealFields: FieldKey[] = [ownerKey, 'crm.deal.opportunity', 'crm.deal.UF_CRM_QA_DATE', 'crm.deal.stageId', 'crm.deal.UF_CRM_QA_FLAG']
const defaults = computed<FilterSnapshot>(() => ({
  applied: { logic: 'and', conditions: [] }, summary: { tokens: [] }, visibleFields: deals.value ? dealFields : ['crm.company.id']
}))
const applied = shallowRef(defaults.value)
const fields = shallowRef<FieldSchema[]>([])
const catalog = computed(() => fields.value
  .filter(f => f.name !== 'title' && f.name !== 'categoryId' && f.operators.length)
  .map(f => ({ ...f, group: f.name.startsWith('UF_') ? 'Пользовательские поля' : title.value })))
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
  select: deals.value ? ['crm.deal.title', 'crm.deal.opportunity'] : ['crm.company.title'],
  sorting: sorting.value.map(item => ({ id: `${scope.value.dataset}.${item.id}` as FieldKey, desc: item.desc })), ...pagination.value
}))
const schema = computed<FilterSchema>(() => ({ version: 1, datasetId: scope.value.dataset, revision: scope.value.revision, fields: fields.value }))
const datasets: DatasetProvider = {
  async listDatasets(_, signal) {
    signal.throwIfAborted()
    return [
      { id: dealScope.dataset, title: 'Сделки · Воронка 0', kind: 'crm', revision: dealScope.revision },
      { id: companyScope.dataset, title: 'Компании', kind: 'crm', revision: companyScope.revision }
    ]
  },
  getSchema(id, signal) {
    return (id === dealScope.dataset ? dealProvider.value : companies.value).getSchema(id, signal)
  }
}
async function validateSource(next: Query, target: FilterSchema, signal: AbortSignal) {
  signal.throwIfAborted()
  return next.scope.dataset === target.datasetId && next.scope.revision === target.revision && target.fields.some(f => f.name === 'title' && f.permissions.displayable)
}
function switchSource(next: Query) {
  if (next.scope.dataset === scope.value.dataset) return
  fields.value = []
  scope.value = next.scope.dataset === dealScope.dataset ? dealScope : companyScope
  sorting.value = []
  apply(defaults.value)
}

// Three disjoint ID ranges represent owners in the synthetic fixture, before pagination.
const owners: EntityOption[] = ['Анна', 'Борис', 'Вера'].map((label, i) => ({ entityType: 'user', id: i + 1, label }))
const employees: EntityProvider = {
  async listEntities(key, input, signal) {
    signal.throwIfAborted()
    if (key !== ownerKey || input.scope.dataset !== dealScope.dataset) throw new Error('Недоступное поле')
    return { items: owners.filter(item => item.label.toLowerCase().includes(input.search.toLowerCase())), more: false }
  }
}
function decorate(list: FieldSchema[]): FieldSchema[] {
  if (!deals.value) return list
  const id = list.find(f => f.name === 'id')!
  const owner: FieldSchema = {
    ...id, key: ownerKey, name: 'assignedById', title: 'Ответственный', type: 'entity', entityType: 'user', operators: ['='],
    capabilities: { ...id.capabilities, sortable: false, displayable: false }
  }
  return [owner, ...list.map((field): FieldSchema => field.name === 'stageId'
    ? { ...field, type: 'enum', operators: ['='], options: [{ label: 'В работе', value: 'NEW' }, { label: 'Выиграна', value: 'WON' }, { label: 'Проиграна', value: 'LOSE' }] }
    : field)]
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
let memory: string | null = null
function presetStore() {
  return createPresetStore({
    scope: dealScope, schema: schema.value, catalog: system,
    titles: ['Мой фильтр', 'Проверка', 'Крупные сделки'],
    storage: { getItem: () => memory, setItem: (_, value) => { memory = value } },
    allow: ({ field, value }) => {
      if (field === 'crm.deal.stageId') return ['NEW', 'WON', 'LOSE'].includes(String(value))
      if (field === ownerKey) return !!value && typeof value === 'object' && 'id' in value && owners.some(o => o.id === value.id && o.entityType === value.entityType)
      if (field === 'crm.deal.UF_CRM_QA_DATE') return !!value && typeof value === 'object' && 'period' in value && !!periodBounds(value, 'ru-RU', new Date())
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
function savePreset(preset: FilterPreset, revision: number) {
  const clean = (group: FilterGroup): FilterGroup => ({
    logic: group.logic,
    conditions: group.conditions.map((item) => {
      if ('conditions' in item) return clean(item)
      const value = item.value
      if (item.field !== ownerKey || !value || typeof value !== 'object' || !('entityType' in value)) return item
      return { ...item, value: { entityType: value.entityType, id: value.id } }
    })
  })
  void editPresets(store => store.save({ ...preset, applied: clean(preset.applied) }, revision))
}
function describeBase(expr?: FilterExpression): string {
  if (!expr) return ''
  if ('conditions' in expr) {
    const parts = expr.conditions.map(describeBase)
    if (!parts.length) return 'Без ограничений'
    return parts.length === 1 ? parts[0]! : '(' + parts.join(expr.logic === 'and' ? ' И ' : ' ИЛИ ') + ')'
  }
  const field = fields.value.find(f => f.key === expr.field)
  const value = expr.value
  const label = field?.options?.find(o => o.value === value)?.label
  if (value && typeof value === 'object' && 'id' in value) return 'Ответственный — ' + owners.find(o => o.id === value.id)?.label
  if (value && typeof value === 'object' && 'period' in value) {
    const range = periodBounds(value, 'ru-RU', new Date())
    return 'Дата проверки от ' + range?.from + ' до ' + range?.to
  }
  const display = typeof value === 'boolean' ? (value ? 'Да' : 'Нет') : String(value)
  return [field?.title, expr.operator, label ?? display].join(' ')
}
function selectPreset(preset: FilterPreset, select: (item: FilterPreset) => void) {
  saved.value = preset
  select(preset)
}
function cancelPreset() {
  presetError.value = ''
  saved.value = personal.value.find(item => item.id === applied.value.presetId)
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
      if (field === ownerKey) {
        if (!value || typeof value !== 'object' || !('id' in value) || !owners.some(o => o.id === value.id && value.entityType === o.entityType)) throw new RangeError('Проверьте ответственного')
        const last = Number(value.id) * 40
        return {
          logic: 'and',
          conditions: [{ field: 'crm.deal.id', operator: '>', value: last - 40 }, { field: 'crm.deal.id', operator: '<=', value: last }]
        }
      }
      if (field !== 'crm.deal.UF_CRM_QA_DATE' || item.operator !== '=' || !value || typeof value !== 'object' || !('period' in value)) return item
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
const sortLabel = computed(() => {
  if (!sorting.value.length) return deals.value ? 'По сумме' : 'По названию'
  return (deals.value ? 'Сумма' : 'Название') + (sorting.value[0]?.desc ? ' ↓' : ' ↑')
})
function sort() {
  sorting.value = [{ id: deals.value ? 'opportunity' : 'title', desc: !sorting.value[0]?.desc }]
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
    data.value = []
    count.value = null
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
  <section v-else class="w-full max-w-5xl min-w-0 space-y-4 px-3 sm:px-5" :aria-label="title">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h1 class="text-xl font-semibold">{{ title }}</h1>
      <B24Badge label="QA · Синтетические данные" />
    </div>
    <div class="flex min-w-0 flex-wrap items-start gap-3">
      <B24DatasetSelector
        v-if="fields.length"
        class="w-full sm:w-52"
        :context="dealScope"
        :provider="datasets"
        :current="schema"
        :query="query"
        :validate="validateSource"
        @apply="switchSource"
      />
      <div v-if="fields.length" class="min-w-0 flex-[1_1_18rem]">
        <B24FilterPanel
          :key="scope.dataset + mode"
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
          <template v-if="deals" #presets="{ draft, select, detachPreset, persistedPreset }">
            <div class="flex min-h-full flex-col">
              <div v-if="draft.presetId" class="mb-3 space-y-1 text-sm wrap-anywhere" role="status">
                <p class="font-medium">Базовый фильтр «{{ draft.summary.tokens.find(token => token.kind === 'preset')?.label }}»</p>
                <p>{{ describeBase(draft.applied.conditions[0]) }}</p>
                <p class="text-description">Остальные условия дополняют базу через «И».</p>
                <B24Button label="Снять базу" size="sm" color="air-tertiary-accent" :disabled="saving || !!presetError" @click="detachPreset" />
              </div>
              <B24PresetList
                class="flex-1"
                :items="[...system, ...personal]"
                :scope="personalScope"
                :draft="draft"
                :persisted-preset="persistedPreset"
                :loading="saving"
                :error="presetError"
                @select="selectPreset($event, select)"
                @save="savePreset"
                @remove="p => editPresets(store => store.remove(p.scope, p.id, p.revision))"
                @move="(p, index) => editPresets(store => store.layout(personal, { id: p.id, index }))"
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
              <B24Button label="Добавить поле" size="sm" color="air-tertiary" />
            </B24FieldCatalogDialog>
          </template>
        </B24FilterPanel>
      </div>
    </div>
    <div class="flex items-center justify-between gap-2 flex-wrap">
      <span>{{ applied.summary.tokens.length ? 'Фильтр применён' : deals ? 'Все сделки' : 'Все компании' }}</span>
      <B24Button :label="sortLabel" @click="sort" />
    </div>
    <div v-if="error" role="alert" class="flex items-center gap-2 flex-wrap">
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
        <template #loading>
          Загрузка…
        </template>
      </B24Table>
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <B24Button label="Назад" :disabled="loading || pagination.pageIndex === 0" @click="move(-1)" />
        <span aria-live="polite" class="wrap-anywhere">Страница {{ pagination.pageIndex + 1 }} · Всего {{ count ?? '—' }}</span>
        <B24Button label="Далее" :disabled="loading || !hasNext" @click="move(1)" />
      </div>
    </template>
    <div class="space-y-2 border-t border-muted pt-3">
      <p class="text-sm text-description">
        Поиск по точному названию. Личные фильтры доступны до перезагрузки страницы.
      </p>
      <p v-if="deals" class="text-sm text-description">
        Тестовые названия для сохранения — «Мой фильтр», «Проверка», «Крупные сделки».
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
