import { computed, onScopeDispose, ref, toRaw, watch } from 'vue'
import { isEqual } from 'ohash/utils'
import type { FieldKey, FieldSchema, FilterCondition, FilterExpression, FilterOperator, FilterPreset, FilterSnapshot, FilterToken } from '../types/filter'
import { periods } from '../utils/filterPeriod'
import { labels, OperatorCodec, operators } from '../utils/operatorCodec'

// Filter snapshots contain only JSON data. Copy through reactive proxies too.
function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

function conditionToken(value: FilterCondition, fields: FieldSchema[], search: boolean): FilterToken {
  const key = value.field
  const field = fields.find(f => f.key === key)
  const raw = value.value
  let detail = labels[value.operator]
  if (raw && typeof raw === 'object' && 'period' in raw) {
    const caption = periods[raw.period as keyof typeof periods] ?? 'Период'
    detail = [caption.replace('N', String(raw.n ?? 'N')), raw.month, raw.quarter, raw.year, raw.start, raw.end].filter(Boolean).join(' ')
  } else if (Array.isArray(raw)) {
    detail += ' (' + raw.length + ')'
  } else if (raw !== null && typeof raw !== 'object') {
    const text = field?.options?.find(o => o.value === raw)?.label ?? (typeof raw === 'boolean' ? raw ? 'Да' : 'Нет' : String(raw))
    detail = value.operator === '=' ? text : (/^[!=<>]+$/.test(value.operator) ? value.operator : detail) + ' ' + text
  }
  const prefix = field?.chipPrefix ?? (field?.title ?? key) + ':'
  const label = prefix ? prefix + ' ' + detail : detail
  return { id: 'field:' + key, kind: search ? 'search' : 'condition', field: key, label }
}

export function buildFilterSummary(snapshot: Pick<FilterSnapshot, 'applied' | 'presetId'>, fields: FieldSchema[], preset?: FilterPreset, searchField?: FieldKey): FilterSnapshot['summary'] {
  const tokens: FilterToken[] = []
  if (snapshot.presetId) {
    const id = snapshot.presetId
    tokens.push({ kind: 'preset', id, label: preset?.id === id ? preset.name : id })
  }
  for (const item of snapshot.applied.conditions) {
    if ('field' in item) tokens.push(conditionToken(item, fields, item.field === searchField))
  }
  return { tokens }
}

type Action = 'apply' | 'clear'
interface PanelEvents {
  beforeApply?: (snapshot: FilterSnapshot, action: Action) => void
  blur?: (reason: Action | 'cancel' | 'external') => void
  searchInput?: (text: string) => void
  presetSelect?: (id: string) => void
  clear?: (snapshot: FilterSnapshot) => void
}

/**
 * Edit a detached copy of the host snapshot. Apply sends one validated snapshot
 * to the host, which owns pagination and loading. Cancel restores the applied
 * values and field order without writing to a preset or executing a query.
 */
export function useFilterPanel(props: {
  modelValue: FilterSnapshot
  defaults: FilterSnapshot
  fields: FieldSchema[]
  inlinePreset?: boolean
  searchDelay?: number | false
  searchField?: FieldKey
  searchOperator?: FilterOperator
  /** Validate schema-declared operations outside the built-in editor registry. */
  validateCustomCondition?: (field: FieldSchema, condition: FilterCondition) => boolean
  presets?: FilterPreset[]
  persistedPreset?: FilterPreset
  disabled?: boolean
  loading?: boolean
  error?: string
}, commit: (snapshot: FilterSnapshot) => void, saveLayout?: (keys: FieldKey[]) => void, events: PanelEvents = {}) {
  const open = ref(false)
  const draft = ref(copy(props.modelValue))
  const layout = ref<FieldKey[]>()
  const applied = computed(() => layout.value && validFields(layout.value)
    ? { ...props.modelValue, visibleFields: layout.value }
    : props.modelValue)
  const persistedPreset = computed(() => props.persistedPreset)
  const errors = ref<Record<string, string | undefined>>({})
  const generation = ref(0)
  const visibleFields = computed(() => draft.value.visibleFields)
  const available = computed(() => props.fields.filter(f => !f.disabled && f.capabilities.filterable && f.permissions.filterable))
  function validFields(keys: FieldKey[]) {
    if (!Array.isArray(keys)) return false
    const selected = new Set(keys)
    return selected.size === keys.length
      && keys.every(key => available.value.some(field => field.key === key && field.operators.length))
      && available.value.every(field => !field.required || selected.has(field.key))
  }
  function allowed(expr: FilterExpression): boolean {
    if (!expr || typeof expr !== 'object') return false
    if ('conditions' in expr) {
      return !('field' in expr) && (expr.logic === 'and' || expr.logic === 'or')
        && Array.isArray(expr.conditions) && expr.conditions.every(allowed)
    }
    if (!('value' in expr)) return false
    const field = available.value.find(f => f.key === expr.field)
    if (!field?.operators.includes(expr.operator)) return false
    try {
      if (!operators(field).includes(expr.operator)) return props.validateCustomCondition?.(field, expr) === true
      OperatorCodec.decode(field, expr)
      return true
    } catch {
      return false
    }
  }
  function validSnapshot(snapshot: FilterSnapshot) {
    if (!snapshot || typeof snapshot !== 'object' || !validFields(snapshot.visibleFields)
      || !allowed(snapshot.applied) || !Array.isArray(snapshot.applied.conditions)) return false
    const { search, presetId, summary } = snapshot
    if (search !== undefined && typeof search !== 'string') return false
    if (presetId !== undefined) {
      const first = snapshot.applied.conditions[0]
      if (typeof presetId !== 'string' || !presetId.trim() || snapshot.applied.logic !== 'and' || !first || !('conditions' in first)) return false
    }
    return Array.isArray(summary?.tokens) && summary.tokens.every(token =>
      token && typeof token.id === 'string' && typeof token.label === 'string'
      && (token.kind === 'condition' || token.kind === 'preset' || token.kind === 'search')
      && (token.field === undefined || typeof token.field === 'string'))
  }
  const invalid = computed(() => !validSnapshot(draft.value) || Object.values(errors.value).some(Boolean))
  let timer: ReturnType<typeof setTimeout> | undefined
  let pendingSearch: FilterSnapshot | undefined
  function stopSearch() {
    clearTimeout(timer)
    timer = undefined
  }
  onScopeDispose(stopSearch, true)
  function replace(snapshot: FilterSnapshot) {
    stopSearch()
    draft.value = copy(snapshot)
    errors.value = {}
    generation.value++
  }
  function close(reason: Action | 'cancel' | 'external') {
    if (!open.value) return
    open.value = false
    events.blur?.(reason)
  }
  function cancel(reason: 'cancel' | 'external' = 'cancel') {
    replace(applied.value)
    close(reason)
  }
  watch(() => props.modelValue, (snapshot) => {
    const ownSearch = toRaw(snapshot) === pendingSearch
    pendingSearch = undefined
    layout.value = undefined
    if (!ownSearch) cancel('external')
  })
  watch(() => [props.disabled, props.loading, props.error, props.searchDelay, props.searchField, props.searchOperator], stopSearch)
  function commitBlocked() {
    return !!(props.disabled || props.loading || props.error)
  }
  function apply() {
    submit('apply')
  }
  function submit(action: Action) {
    stopSearch()
    if (commitBlocked() || invalid.value) return
    const snapshot = copy(draft.value)
    events.beforeApply?.(copy(snapshot), action)
    if (action === 'clear') events.clear?.(copy(snapshot))
    close(action)
    commit(snapshot)
    replace(snapshot)
  }
  function resetValues() {
    replace({ applied: { logic: 'and', conditions: [] }, visibleFields: visibleFields.value, summary: { tokens: [] } })
  }
  function clear() {
    reset()
  }
  function reset(options?: { keepSearch?: boolean }) {
    if (commitBlocked() || !validFields(visibleFields.value)) return
    const text = options?.keepSearch ? search.value : ''
    resetValues()
    if (text) search.value = text
    submit('clear')
  }
  function setFields(keys: FieldKey[]) {
    if (!validFields(keys)) return
    draft.value.visibleFields = [...keys]
    // Field layout is independent of unsubmitted values and preset previews.
    if (draft.value.presetId === props.modelValue.presetId && !props.disabled && !props.loading) {
      layout.value = [...keys]
      saveLayout?.([...keys])
    }
    errors.value = Object.fromEntries(Object.entries(errors.value).filter(([key]) => keys.includes(key as FieldKey)))
  }
  function restoreFields() {
    setFields(props.defaults.visibleFields)
  }
  function move(index: number, offset: number) {
    const keys = [...visibleFields.value]
    const target = index + offset
    if (!keys[index] || !keys[target]) return
    keys.splice(target, 0, ...keys.splice(index, 1))
    setFields(keys)
  }
  function select(preset: FilterPreset) {
    replace({
      ...(draft.value.search ? { search: draft.value.search } : {}),
      presetId: preset.id, applied: { logic: 'and', conditions: [preset.applied] },
      visibleFields: preset.visibleFields, summary: { tokens: [{ kind: 'preset', label: preset.name, id: preset.id }] }
    })
    events.presetSelect?.(preset.id)
  }
  function setPreset(id: string) {
    const preset = props.presets?.find(item => item.id === id)
    if (!preset || commitBlocked() || typeof id !== 'string' || !id.trim() || typeof preset.name !== 'string'
      || !validFields(preset.visibleFields) || !allowed(preset.applied) || !Array.isArray(preset.applied.conditions)) return false
    select(preset)
    return true
  }
  function extendFilter(conditions: FilterCondition[]) {
    if (commitBlocked() || !Array.isArray(conditions) || !conditions.every(item => allowed(item) && !('conditions' in item))) return false
    stopSearch()
    for (const item of conditions) update(item.field, item, item.field === props.searchField)
    return true
  }
  function setValues(snapshot: FilterSnapshot) {
    if (commitBlocked() || !validSnapshot(snapshot)) return false
    replace(snapshot)
    return true
  }
  function editablePreset(snapshot: FilterSnapshot): FilterCondition[] {
    const base = snapshot.applied.conditions[0]
    if (!props.inlinePreset || !snapshot.presetId || snapshot.applied.logic !== 'and'
      || !base || !('conditions' in base) || base.logic !== 'and') return []
    const simple = base.conditions.filter((c): c is FilterCondition => 'field' in c)
    if (simple.length !== base.conditions.length || new Set(simple.map(c => c.field)).size !== simple.length) return []
    return simple
  }
  function condition(key: FieldKey, snapshot = draft.value) {
    return snapshot.applied.conditions.find((c): c is FilterCondition => 'field' in c && c.field === key)
      ?? editablePreset(snapshot).find(c => c.field === key)
  }
  function removeField(snapshot: FilterSnapshot, key: FieldKey) {
    const index = snapshot.applied.conditions.findIndex(c => 'field' in c && c.field === key)
    if (index !== -1) snapshot.applied.conditions.splice(index, 1)
    snapshot.summary.tokens = snapshot.summary.tokens.filter(t => t.field !== key)
  }
  function update(key: FieldKey, value?: FilterCondition, search = false) {
    updateSnapshot(draft.value, key, value, search)
  }
  function updateSnapshot(snapshot: FilterSnapshot, key: FieldKey, value?: FilterCondition, search = false) {
    if (value && value.field !== key) return
    const inherited = editablePreset(snapshot)
    if (inherited.some(c => c.field === key)) {
      if (commitBlocked()) return
      removePreset(snapshot)
      for (const inheritedCondition of inherited) {
        if (inheritedCondition.field !== key && !condition(inheritedCondition.field, snapshot)) updateSnapshot(snapshot, inheritedCondition.field, inheritedCondition)
      }
    }
    removeField(snapshot, key)
    if (!value) return
    snapshot.applied.conditions.push(copy(value))
    snapshot.summary.tokens.push(conditionToken(value, props.fields, search))
  }
  function searchText(snapshot: FilterSnapshot) {
    return props.searchField ? String(condition(props.searchField, snapshot)?.value ?? '') : snapshot.search ?? ''
  }
  function writeSearch(snapshot: FilterSnapshot, text: string) {
    const field = props.searchField
    if (field) {
      updateSnapshot(snapshot, field, text ? { field, operator: props.searchOperator ?? 'contains', value: text } : undefined, true)
    } else if (text) snapshot.search = text
    else delete snapshot.search
  }
  const search = computed({
    get: () => searchText(draft.value),
    set: (text: string) => writeSearch(draft.value, text)
  })
  function inputSearch(text: string) {
    stopSearch()
    search.value = text
    scheduleSearch(text)
    events.searchInput?.(text)
  }
  function scheduleSearch(text: string) {
    const delay = props.searchDelay ?? 500
    if (delay === false || commitBlocked()) return
    timer = setTimeout(() => {
      timer = undefined
      if (commitBlocked() || search.value !== text) return
      // Typing should not commit unfinished field edits, including in field search mode.
      if (text === searchText(applied.value)) return
      const snapshot = copy(applied.value)
      writeSearch(snapshot, text)
      if (!validSnapshot(snapshot)) return
      events.beforeApply?.(copy(snapshot), 'apply')
      if (!invalid.value && isEqual(draft.value, snapshot)) close('apply')
      pendingSearch = snapshot
      commit(snapshot)
    }, Math.max(0, delay))
  }
  function detachPreset() {
    if (commitBlocked()) return
    removePreset(draft.value)
  }
  function removePreset(snapshot: FilterSnapshot) {
    const first = snapshot.applied.conditions[0]
    if (!snapshot.presetId || snapshot.applied.logic !== 'and' || !first || !('conditions' in first)) return
    snapshot.applied.conditions.shift()
    delete snapshot.presetId
    snapshot.summary.tokens = snapshot.summary.tokens.filter(t => t.kind !== 'preset')
  }
  function remove(selection: FilterToken | FilterToken[]) {
    if (commitBlocked()) return
    // A chip edits the applied snapshot, never implicitly submits an unrelated draft.
    const snapshot = copy(applied.value)
    const tokens = Array.isArray(selection) ? selection : [selection]
    if (!tokens.length) return
    for (const token of tokens) {
      if (token.kind === 'preset') {
        if (snapshot.presetId !== token.id) return
        if (!snapshot.applied.conditions[0] || !('conditions' in snapshot.applied.conditions[0])) return
        snapshot.applied.conditions.shift()
        delete snapshot.presetId
        snapshot.summary.tokens = snapshot.summary.tokens.filter(t => t.kind !== 'preset')
      } else if (token.field) removeField(snapshot, token.field)
      else return
    }
    if (!validSnapshot(snapshot)) return
    replace(snapshot)
    apply()
  }
  return { getValues: () => copy(draft.value), setValues, reset, setPreset, extendFilter, open, applied, persistedPreset, draft, search, inputSearch, visibleFields, generation, errors, available, invalid, replace, cancel, apply, clear, resetValues, setFields, restoreFields, move, select, detachPreset, condition, update, remove }
}
