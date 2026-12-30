// Version 1. Keys are opaque: never derive the transport name by splitting a key.
export type FieldKey = `${string}.${string}`
export type FieldType = 'string' | 'number' | 'integer' | 'decimal' | 'money' | 'boolean' | 'date' | 'datetime' | 'enum' | 'entity' | 'unknown'
export type FilterOperator = '=' | '!=' | '>' | '>=' | '<' | '<=' | 'in' | 'notIn' | 'between' | 'empty' | 'filled' | 'contains' | 'exists'
export interface EntityRef {
  entityType: string
  id: string | number
  recursive?: boolean
  all?: boolean
}
export interface FilterPeriod {
  period: string
  timezone: string
  n?: number
  year?: number
  month?: number
  quarter?: number
  start?: string
  end?: string
}
export type FilterScalar = string | number | boolean | null | EntityRef | { amount: string, currency: string } | FilterPeriod
export type FilterValue = FilterScalar | FilterScalar[] | { from: FilterScalar, to: FilterScalar }
export interface FilterCondition {
  field: FieldKey
  operator: FilterOperator
  value: FilterValue
}
export interface FilterGroup {
  logic: 'and' | 'or'
  conditions: FilterExpression[]
}
export type FilterExpression = FilterCondition | FilterGroup
export interface FieldCapabilities {
  filterable: boolean
  sortable: boolean
  displayable: boolean
  editable: boolean
}
export interface FilterOption {
  label: string
  value: FilterScalar
  disabled?: boolean
}
export interface FieldSchema {
  /** Prefix including punctuation for the search chip only. Empty hides the prefix. */
  chipPrefix?: string
  key: FieldKey
  name: string
  title: string
  type: FieldType
  sourceType?: string
  multiple: boolean
  elementType?: string
  validation?: Record<string, unknown>
  capabilities: FieldCapabilities
  permissions: FieldCapabilities
  operators: FilterOperator[]
  group?: string
  required?: boolean
  disabled?: boolean
  reason?: string
  defaultFilter?: boolean
  defaultColumn?: boolean
  dependencies?: FieldKey[]
  options?: FilterOption[]
  entityType?: string
}
export interface Dataset {
  id: string
  title: string
  kind: string
  revision: string
  disabled?: boolean
}
export interface FilterSchema {
  version: 1
  datasetId: string
  revision: string
  fields: FieldSchema[]
}
export interface FilterContext {
  memberId: string
  install: string
  user: string
  context: string
}
export interface FilterScope extends FilterContext {
  dataset: string
  revision: string
}
export interface FilterToken {
  id: string
  label: string
  kind: 'preset' | 'condition' | 'search'
  field?: FieldKey
}
export interface ApplySummary {
  tokens: FilterToken[]
}
export interface FilterSnapshot {
  /** Free text supplied to the host independently of structured field conditions. */
  search?: string
  applied: FilterGroup
  visibleFields: FieldKey[]
  summary: ApplySummary
  presetId?: string
}
export interface Query {
  scope: FilterScope
  applied: FilterGroup
  select: FieldKey[]
  sorting: { id: FieldKey, desc: boolean }[]
  pageIndex: number
  pageSize: number
}
export type FilterCount = string | null
export type FilterErrorCode = 'forbidden' | 'unavailable' | 'invalid' | 'conflict' | 'network' | 'rateLimit' | 'server' | 'cancelled'
export interface FilterError {
  code: FilterErrorCode
  message: string
  field?: FieldKey
}
export type FilterState<T> = { status: 'idle' | 'loading' | 'cancelled' } | { status: 'success', data: T } | { status: 'error', error: FilterError }
export interface OptionQuery {
  scope: FilterScope
  search: string
  page: number
  limit: number
  category?: 'recent' | 'departments' | 'search'
  parent?: EntityRef
  dependencies?: FilterCondition[]
}
export interface OptionPage<T> {
  items: T[]
  more: boolean
}
export interface EntityOption extends EntityRef {
  label: string
  hasChildren?: boolean
  disabled?: boolean
}
export interface EntityProvider {
  listEntities(field: FieldKey, query: OptionQuery, signal: AbortSignal): Promise<OptionPage<EntityOption>>
}
export interface DatasetProvider {
  listDatasets(context: FilterContext, signal: AbortSignal): Promise<Dataset[]>
  getSchema(datasetId: string, signal: AbortSignal): Promise<FilterSchema>
}
export interface OptionsProvider {
  listOptions(field: FieldKey, query: OptionQuery, signal: AbortSignal): Promise<OptionPage<FilterOption>>
}
// One instance per host context. Mandatory baseScope stays private to the provider.
export interface FilterDataSource<Row> extends DatasetProvider, OptionsProvider {
  list(query: Query, signal: AbortSignal): Promise<Row[]>
  count(query: Query, signal: AbortSignal): Promise<FilterCount>
}
export interface PresetScope extends FilterScope {
  kind: 'system' | 'personal' | 'shared'
}
export interface FilterPreset {
  version: 1
  id: string
  name: string
  revision: number
  scope: PresetScope
  applied: FilterGroup
  visibleFields: FieldKey[]
  pinned?: boolean
  isDefault?: boolean
  order?: number
  permissions: { edit: boolean, delete: boolean }
}
// Require every scope dimension. Never overwrite a mismatched schema or revision.
// Expected revision 0 means create. Shared writes require separate host authorization.
export interface PresetStore {
  list(scope: PresetScope, signal: AbortSignal): Promise<FilterPreset[]>
  save(preset: FilterPreset, expectedRevision: number): Promise<FilterPreset>
  remove(scope: PresetScope, id: string, expectedRevision: number): Promise<void>
}
