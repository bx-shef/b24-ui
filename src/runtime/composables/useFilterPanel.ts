import { computed, onScopeDispose, ref, toRaw, watch } from 'vue'
import { isEqual } from 'ohash/utils'
import type { FieldKey, FieldSchema, FilterCondition, FilterOperator, FilterPreset, FilterSnapshot, FilterToken } from '../types/filter'
import { buildFilterSummary, cleanEntityValues, snapshotChecks } from '../utils/filterSnapshot'

// Filter snapshots contain only JSON data. Copy through reactive proxies too.
function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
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
  searchable?: boolean
  preserveSearchOnDisable?: boolean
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
  const omitText = computed(() => props.searchable === false && !props.preserveSearchOnDisable)
  function prepare(snapshot: FilterSnapshot) {
    const next = copy(snapshot)
    if (omitText.value) delete next.search
    if (cleanEntityValues(next.applied)) next.summary = describe(next)
    return next
  }
  const draft = ref(prepare(props.modelValue))
  const layout = ref<FieldKey[]>()
  const applied = computed(() => layout.value && validFields(layout.value)
    ? { ...props.modelValue, visibleFields: layout.value }
    : props.modelValue)
  const persistedPreset = computed(() => props.persistedPreset)
  const errors = ref<Record<string, string | undefined>>({})
  const generation = ref(0)
  const visibleFields = computed(() => draft.value.visibleFields)
  const available = computed(() => props.fields.filter(f => !f.disabled && f.capabilities.filterable && f.permissions.filterable))
  const { validFields, allowed, validSnapshot } = snapshotChecks(() => available.value, props)
  const invalid = computed(() => !validSnapshot(draft.value) || Object.values(errors.value).some(Boolean))
  // Keep one chip per root expression in the same order as the tree. The preset
  // represents its entire first group. Preserve unique, host-supplied field labels.
  function describe(snapshot: FilterSnapshot, live = false) {
    const preset = props.presets?.find(item => item.id === snapshot.presetId) ?? props.persistedPreset
    const result = buildFilterSummary(snapshot, props.fields, preset, props.searchField, live)
    const custom = new Map<FieldKey, FilterToken>()
    for (const token of snapshot.summary.tokens) {
      if (token.kind === 'preset' && token.id === snapshot.presetId && preset?.id !== token.id) result.tokens[0] = token
      if (token.field && token.kind !== 'preset' && token.id !== 'field:' + token.field && !token.id.startsWith('condition:')) {
        custom.set(token.field, token)
      }
    }
    const used = new Set(result.tokens.map(t => t.id))
    for (const [i, token] of result.tokens.entries()) {
      if (!token.field || token.id !== 'field:' + token.field) continue
      const saved = custom.get(token.field)
      if (saved && !used.has(saved.id) && props.fields.some(f => f.key === token.field && f.type !== 'entity')) {
        result.tokens[i] = { ...token, id: saved.id, label: snapshot.applied.logic === 'or' && result.tokens.length > 1 && !saved.label.startsWith('ИЛИ ') ? 'ИЛИ ' + saved.label : saved.label }
        used.add(saved.id)
      }
    }
    return result
  }
  function display(snapshot: FilterSnapshot) {
    const result = describe(snapshot, true)
    if (props.searchable === false && snapshot.search) {
      let id = 'text'
      while (result.tokens.some(token => token.id === id)) id += ':'
      result.tokens.push({ id, kind: 'search', label: 'Поиск: ' + snapshot.search })
    }
    return result
  }
  const summary = computed(() => display(applied.value))
  const draftSummary = computed(() => display(draft.value))
  let timer: ReturnType<typeof setTimeout> | undefined
  let pendingSearch: FilterSnapshot | undefined
  function stopSearch() {
    clearTimeout(timer)
    timer = undefined
  }
  onScopeDispose(stopSearch, true)
  function replace(snapshot: FilterSnapshot) {
    stopSearch()
    draft.value = prepare(snapshot)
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
  watch(() => [props.disabled, props.loading, props.error, props.searchDelay, props.searchable, props.searchField, props.searchOperator], stopSearch)
  watch([() => props.searchable, () => props.preserveSearchOnDisable], ([enabled]) => {
    if (enabled === false) {
      stopSearch()
      if (omitText.value) delete draft.value.search
      else if (!props.searchField) writeSearch(draft.value, applied.value.search ?? '')
    }
  })
  let submitting = false
  function commitBlocked() {
    return submitting || !!(props.disabled || props.loading || props.error)
  }
  function apply() {
    submit('apply')
  }
  function submit(action: Action) {
    stopSearch()
    if (commitBlocked() || invalid.value) return
    const snapshot = prepare(draft.value)
    if (!snapshot.summary.tokens.length) snapshot.summary = describe(snapshot)
    dispatch(snapshot, action)
  }
  function dispatch(snapshot: FilterSnapshot, action: Action, automatic = false) {
    // Host listeners can call apply/reset synchronously, even from before-apply.
    submitting = true
    try {
      events.beforeApply?.(copy(snapshot), action)
      if (action === 'clear') events.clear?.(copy(snapshot))
      if (!automatic || (!invalid.value && isEqual(draft.value, snapshot))) close(action)
      if (automatic) pendingSearch = snapshot
      commit(snapshot)
      if (!automatic) replace(snapshot)
    } finally {
      submitting = false
    }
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
    for (const item of conditions) {
      const group = draft.value.applied.conditions
      const index = group.findIndex(c => 'field' in c && c.field === item.field && c.operator === item.operator)
      if (index >= 0) group[index] = copy(item)
      else group.push(copy(item))
      draft.value.summary.tokens = draft.value.summary.tokens.filter(token => token.field !== item.field)
    }
    cleanEntityValues(draft.value.applied)
    draft.value.summary = describe(draft.value)
    return true
  }
  function setValues(snapshot: FilterSnapshot) {
    if (commitBlocked() || !validSnapshot(snapshot)) return false
    replace(snapshot)
    if (snapshot.applied.logic === 'or' || snapshot.applied.conditions.length > 1 || snapshot.applied.conditions.some(c => 'conditions' in c)) {
      draft.value.summary = describe(draft.value)
    }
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
  function update(key: FieldKey, value?: FilterCondition) {
    updateSnapshot(draft.value, key, value)
  }
  function updateSnapshot(snapshot: FilterSnapshot, key: FieldKey, value?: FilterCondition) {
    if (value && value.field !== key) return
    const inherited = editablePreset(snapshot)
    if (!snapshot.applied.conditions.some(c => 'field' in c && c.field === key) && inherited.some(c => c.field === key)) {
      if (commitBlocked()) return
      removePreset(snapshot)
      // An added upper bound must not erase an inherited lower bound on another field.
      snapshot.applied.conditions.unshift(...copy(inherited.filter(item => item.field !== key)))
    }
    const group = snapshot.applied.conditions
    let index = group.findIndex(c => 'field' in c && c.field === key && c.operator === value?.operator)
    if (index < 0) index = group.findIndex(c => 'field' in c && c.field === key)
    if (index >= 0) group.splice(index, 1, ...(value ? [copy(value)] : []))
    else if (value) group.push(copy(value))
    if (!group.length) snapshot.applied.logic = 'and'
    cleanEntityValues(snapshot.applied)
    snapshot.summary.tokens = snapshot.summary.tokens.filter(t => t.field !== key)
    snapshot.summary = describe(snapshot)
  }
  function searchText(snapshot: FilterSnapshot) {
    return props.searchField ? String(condition(props.searchField, snapshot)?.value ?? '') : snapshot.search ?? ''
  }
  function writeSearch(snapshot: FilterSnapshot, text: string) {
    const field = props.searchField
    if (field) {
      const legacy = !snapshot.summary.tokens.length && snapshot.applied.conditions.length > 0
      updateSnapshot(snapshot, field, text ? { field, operator: props.searchOperator ?? 'contains', value: text } : undefined)
      if (legacy) snapshot.summary.tokens.sort((a, b) => Number(b.kind === 'search') - Number(a.kind === 'search'))
    } else if (text) snapshot.search = text
    else delete snapshot.search
  }
  const search = computed({
    get: () => searchText(draft.value),
    set: (text: string) => writeSearch(draft.value, text)
  })
  function inputSearch(text: string) {
    stopSearch()
    if (props.searchable === false) return
    search.value = text
    scheduleSearch(text)
    events.searchInput?.(text)
  }
  function scheduleSearch(text: string) {
    const delay = props.searchDelay ?? 500
    if (delay === false || commitBlocked()) return
    timer = setTimeout(() => {
      timer = undefined
      if (props.searchable === false || commitBlocked() || search.value !== text) return
      // Typing should not commit unfinished field edits, including in field search mode.
      if (text === searchText(applied.value)) return
      const snapshot = prepare(applied.value)
      writeSearch(snapshot, text)
      if (!validSnapshot(snapshot)) return
      dispatch(snapshot, 'apply', true)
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
    snapshot.summary = describe(snapshot)
  }
  function remove(selection: FilterToken | FilterToken[]) {
    if (commitBlocked()) return
    // A chip edits the applied snapshot, never implicitly submits an unrelated draft.
    const snapshot = copy(applied.value)
    const tokens = Array.isArray(selection) ? selection : [selection]
    if (!tokens.length) return
    const current = display(snapshot).tokens
    const removed = new Set<number>()
    for (const token of tokens) {
      const index = current.findIndex(item => isEqual(token, item))
      if (index < 0 || removed.has(index)) return
      removed.add(index)
      if (token.kind === 'preset') delete snapshot.presetId
      if (token.kind === 'search' && !token.field) delete snapshot.search
    }
    snapshot.applied.conditions = snapshot.applied.conditions.filter((_, index) => !removed.has(index))
    if (!snapshot.applied.conditions.length) snapshot.applied.logic = 'and'
    snapshot.summary = describe(snapshot)
    if (!validSnapshot(snapshot)) return
    replace(snapshot)
    apply()
  }
  return { summary, draftSummary, getValues: () => prepare(draft.value), setValues, reset, setPreset, extendFilter, open, applied, persistedPreset, draft, search, inputSearch, visibleFields, generation, errors, available, invalid, replace, cancel, apply, clear, resetValues, setFields, restoreFields, move, select, detachPreset, condition, update, remove }
}
