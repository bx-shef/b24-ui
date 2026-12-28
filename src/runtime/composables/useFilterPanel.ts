import { computed, ref, watch } from 'vue'
import type { FieldKey, FieldSchema, FilterCondition, FilterExpression, FilterOperator, FilterPreset, FilterSnapshot, FilterToken } from '../types/filter'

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
  searchField?: FieldKey
  searchOperator?: FilterOperator
  persistedPreset?: FilterPreset
  disabled?: boolean
  loading?: boolean
  error?: string
}, commit: (snapshot: FilterSnapshot) => void) {
  const open = ref(false)
  const draft = ref(copy(props.modelValue))
  const applied = computed(() => props.modelValue)
  const persistedPreset = computed(() => props.persistedPreset)
  const errors = ref<Record<string, string | undefined>>({})
  const generation = ref(0)
  const visibleFields = computed(() => draft.value.visibleFields)
  const available = computed(() => props.fields.filter(f => !f.disabled && f.capabilities.filterable && f.permissions.filterable))
  function allowed(expr: FilterExpression): boolean {
    if ('conditions' in expr) return expr.conditions.every(allowed)
    return available.value.some(f => f.key === expr.field && f.operators.includes(expr.operator))
  }
  const invalid = computed(() => !allowed(draft.value.applied) || Object.values(errors.value).some(Boolean))
  function replace(snapshot: FilterSnapshot) {
    draft.value = copy(snapshot)
    errors.value = {}
    generation.value++
  }
  function cancel() {
    replace(applied.value)
    open.value = false
  }
  watch(() => props.modelValue, cancel)
  function commitBlocked() {
    return !!(props.disabled || props.loading || props.error)
  }
  function apply() {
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
    if (commitBlocked()) return
    resetValues()
    apply()
  }
  function setFields(keys: FieldKey[]) {
    draft.value.visibleFields = [...new Set(keys)].filter(key => available.value.some(f => f.key === key))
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
      presetId: preset.id, applied: { logic: 'and', conditions: [preset.applied] },
      visibleFields: preset.visibleFields, summary: { tokens: [{ kind: 'preset', label: preset.name, id: preset.id }] }
    })
  }
  function condition(key: FieldKey) {
    return draft.value.applied.conditions.find((c): c is FilterCondition => 'field' in c && c.field === key)
  }
  function update(key: FieldKey, value?: FilterCondition, search = false) {
    if (value && value.field !== key) return
    const snapshot = draft.value
    const previous = condition(key)
    if (previous) snapshot.applied.conditions.splice(snapshot.applied.conditions.indexOf(previous), 1)
    snapshot.summary.tokens = snapshot.summary.tokens.filter(t => t.field !== key)
    if (!value) return
    snapshot.applied.conditions.push(copy(value))
    const title = props.fields.find(f => f.key === key)?.title ?? key
    const detail = typeof value.value === 'object' ? '' : ' ' + String(value.value)
    snapshot.summary.tokens.push({ id: 'field:' + key, kind: search ? 'search' : 'condition', field: key, label: title + ' ' + value.operator + detail })
  }
  const search = computed({
    get: () => props.searchField ? String(condition(props.searchField)?.value ?? '') : '',
    set(text: string) {
      const field = props.searchField
      if (field) update(field, text ? { field, operator: props.searchOperator ?? 'contains', value: text } : undefined, true)
    }
  })
  function detachPreset() {
    if (commitBlocked()) return
    const snapshot = draft.value
    const first = snapshot.applied.conditions[0]
    if (!snapshot.presetId || snapshot.applied.logic !== 'and' || !first || !('conditions' in first)) return
    snapshot.applied.conditions.shift()
    delete snapshot.presetId
    snapshot.summary.tokens = snapshot.summary.tokens.filter(t => t.kind !== 'preset')
  }
  function remove(token: FilterToken) {
    if (commitBlocked()) return
    // A chip edits the applied snapshot, never implicitly submits an unrelated draft.
    replace(applied.value)
    if (token.kind === 'preset') {
      const snapshot = draft.value
      if (snapshot.presetId !== token.id) return
      if (snapshot.summary.tokens.length === 1) resetValues()
      else {
        if (!snapshot.applied.conditions[0] || !('conditions' in snapshot.applied.conditions[0])) return
        snapshot.applied.conditions.shift()
        delete snapshot.presetId
        snapshot.summary.tokens = snapshot.summary.tokens.filter(t => t.kind !== 'preset')
      }
    } else if (token.field) update(token.field)
    else return
    apply()
  }
  return { open, applied, persistedPreset, draft, search, visibleFields, generation, errors, available, invalid, replace, cancel, apply, clear, resetValues, setFields, restoreFields, move, select, detachPreset, condition, update, remove }
}
