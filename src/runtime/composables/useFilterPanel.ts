import { computed, onScopeDispose, ref, toRaw, watch } from 'vue'
import { isEqual } from 'ohash/utils'
import type { FieldKey, FieldSchema, FilterCondition, FilterExpression, FilterOperator, FilterPreset, FilterSnapshot, FilterToken } from '../types/filter'
import { periods } from '../utils/filterPeriod'
import { labels, OperatorCodec, operators } from '../utils/operatorCodec'

// Filter snapshots contain only JSON data. Copy through reactive proxies too.
function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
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
  persistedPreset?: FilterPreset
  disabled?: boolean
  loading?: boolean
  error?: string
}, commit: (snapshot: FilterSnapshot) => void, saveLayout?: (keys: FieldKey[]) => void) {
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
    const selected = new Set(keys)
    return selected.size === keys.length
      && keys.every(key => available.value.some(field => field.key === key && field.operators.length))
      && available.value.every(field => !field.required || selected.has(field.key))
  }
  function allowed(expr: FilterExpression): boolean {
    if ('conditions' in expr) return (expr.logic === 'and' || expr.logic === 'or') && expr.conditions.every(allowed)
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
    return validFields(snapshot.visibleFields) && allowed(snapshot.applied)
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
  function cancel() {
    replace(applied.value)
    open.value = false
  }
  watch(() => props.modelValue, (snapshot) => {
    const ownSearch = toRaw(snapshot) === pendingSearch
    pendingSearch = undefined
    layout.value = undefined
    if (!ownSearch) cancel()
  })
  watch(() => [props.disabled, props.error, props.searchDelay], stopSearch)
  function commitBlocked() {
    return !!(props.disabled || props.loading || props.error)
  }
  function apply() {
    stopSearch()
    if (commitBlocked() || invalid.value) return
    const snapshot = copy(draft.value)
    open.value = false
    commit(snapshot)
    replace(snapshot)
  }
  function resetValues() {
    replace({ applied: { logic: 'and', conditions: [] }, visibleFields: visibleFields.value, summary: { tokens: [] } })
  }
  function clear() {
    if (commitBlocked() || !validFields(visibleFields.value)) return
    resetValues()
    apply()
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
  }
  function editablePreset(): FilterCondition[] {
    const snapshot = draft.value
    const base = snapshot.applied.conditions[0]
    if (!props.inlinePreset || !snapshot.presetId || snapshot.applied.logic !== 'and'
      || !base || !('conditions' in base) || base.logic !== 'and') return []
    const simple = base.conditions.filter((c): c is FilterCondition => 'field' in c)
    if (simple.length !== base.conditions.length || new Set(simple.map(c => c.field)).size !== simple.length) return []
    return simple
  }
  function condition(key: FieldKey) {
    return draft.value.applied.conditions.find((c): c is FilterCondition => 'field' in c && c.field === key)
      ?? editablePreset().find(c => c.field === key)
  }
  function removeField(snapshot: FilterSnapshot, key: FieldKey) {
    const index = snapshot.applied.conditions.findIndex(c => 'field' in c && c.field === key)
    if (index !== -1) snapshot.applied.conditions.splice(index, 1)
    snapshot.summary.tokens = snapshot.summary.tokens.filter(t => t.field !== key)
  }
  function update(key: FieldKey, value?: FilterCondition, search = false) {
    if (value && value.field !== key) return
    const inherited = editablePreset()
    if (inherited.some(c => c.field === key)) {
      if (commitBlocked()) return
      detachPreset()
      for (const inheritedCondition of inherited) {
        if (inheritedCondition.field !== key && !condition(inheritedCondition.field)) update(inheritedCondition.field, inheritedCondition)
      }
    }
    const snapshot = draft.value
    removeField(snapshot, key)
    if (!value) return
    snapshot.applied.conditions.push(copy(value))
    const field = props.fields.find(f => f.key === key)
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
    snapshot.summary.tokens.push({ id: 'field:' + key, kind: search ? 'search' : 'condition', field: key, label })
  }
  const search = computed({
    get: () => props.searchField ? String(condition(props.searchField)?.value ?? '') : draft.value.search ?? '',
    set(text: string) {
      const field = props.searchField
      if (!field) {
        if (text) draft.value.search = text
        else delete draft.value.search
        return
      }
      update(field, text ? { field, operator: props.searchOperator ?? 'contains', value: text } : undefined, true)
    }
  })
  function inputSearch(text: string) {
    stopSearch()
    search.value = text
    const delay = props.searchDelay ?? 500
    if (delay === false || commitBlocked()) return
    timer = setTimeout(() => {
      timer = undefined
      if (commitBlocked() || search.value !== text) return
      if (props.searchField) {
        apply()
        return
      }
      // Typing should not commit unfinished field edits.
      if (text === (applied.value.search ?? '')) return
      const snapshot = copy(applied.value)
      if (text) snapshot.search = text
      else delete snapshot.search
      if (!validSnapshot(snapshot)) return
      if (!invalid.value && isEqual(draft.value, snapshot)) open.value = false
      pendingSearch = snapshot
      commit(snapshot)
    }, Math.max(0, delay))
  }
  function detachPreset() {
    if (commitBlocked()) return
    const snapshot = draft.value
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
  return { open, applied, persistedPreset, draft, search, inputSearch, visibleFields, generation, errors, available, invalid, replace, cancel, apply, clear, resetValues, setFields, restoreFields, move, select, detachPreset, condition, update, remove }
}
