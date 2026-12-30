import type { FieldKey, FieldSchema, FilterCondition, FilterExpression, FilterPreset, FilterSnapshot, FilterToken } from '../types/filter'
import { periods } from './filterPeriod'
import { labels, OperatorCodec, operators } from './operatorCodec'

/** Render an editor condition using the current schema. */
export function conditionToken(value: FilterCondition, fields: FieldSchema[], search: boolean): FilterToken {
  const key = value.field
  const field = fields.find(f => f.key === key)
  const raw = value.value
  let detail = labels[value.operator]
  if (raw && typeof raw === 'object' && 'period' in raw) {
    const caption = periods[raw.period as keyof typeof periods] ?? 'Период'
    detail = [caption.replace('N', String(raw.n ?? 'N')), raw.month, raw.quarter, raw.year, raw.start, raw.end].filter(Boolean).join(' ')
  } else if (raw && typeof raw === 'object' && 'from' in raw) {
    const boundary = (v: typeof raw.from) => v && typeof v === 'object' && 'amount' in v
      ? v.amount + ' ' + v.currency
      : String(v ?? '')
    detail = boundary(raw.from) + '–' + boundary(raw.to)
  } else if (raw && typeof raw === 'object' && 'amount' in raw) {
    detail = (value.operator === '=' ? '' : value.operator + ' ') + raw.amount + ' ' + raw.currency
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

/** Regenerate presentation tokens without persisting translated text. */
export function buildFilterSummary(snapshot: Pick<FilterSnapshot, 'applied' | 'presetId'>, fields: FieldSchema[], preset?: FilterPreset, searchField?: FieldKey): FilterSnapshot['summary'] {
  const tokens: FilterToken[] = []
  if (snapshot.presetId) {
    const id = snapshot.presetId
    tokens.push({ kind: 'preset', id, label: preset?.id === id ? preset.name : id })
  }
  const { logic, conditions } = snapshot.applied
  const counts = new Map<FieldKey, number>()
  for (const item of conditions) {
    if ('field' in item) counts.set(item.field, (counts.get(item.field) ?? 0) + 1)
  }
  function describe(item: FilterExpression): string {
    if ('field' in item) return conditionToken(item, fields, false).label
    const glue = item.logic === 'and' ? ' И ' : ' ИЛИ '
    return '(' + item.conditions.map(describe).join(glue) + ')'
  }
  for (const [index, item] of conditions.entries()) {
    if (!index && snapshot.presetId) continue
    const token: FilterToken = 'field' in item
      ? conditionToken(item, fields, item.field === searchField)
      : { id: 'group:' + index, kind: 'condition', label: describe(item) }
    if (token.field && counts.get(token.field)! > 1) token.id = 'condition:' + index
    if (logic === 'or' && conditions.length > 1) token.label = 'ИЛИ ' + token.label
    tokens.push(token)
  }
  return { tokens }
}

/** Share the same validation for external configuration and interactive edits. */
export function snapshotChecks(available: () => FieldSchema[], props: {
  validateCustomCondition?: (field: FieldSchema, condition: FilterCondition) => boolean
}) {
  function validFields(keys: FieldKey[]) {
    if (!Array.isArray(keys)) return false
    const selected = new Set(keys)
    return selected.size === keys.length
      && keys.every(key => available().some(field => field.key === key && field.operators.length))
      && available().every(field => !field.required || selected.has(field.key))
  }
  function allowed(expr: FilterExpression): boolean {
    if (!expr || typeof expr !== 'object') return false
    if ('conditions' in expr) {
      return !('field' in expr) && (expr.logic === 'and' || expr.logic === 'or')
        && Array.isArray(expr.conditions) && expr.conditions.every(allowed)
    }
    if (!('value' in expr)) return false
    const field = available().find(f => f.key === expr.field)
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
  return { validFields, allowed, validSnapshot }
}

/** Build a detached, schema-checked panel value from JSON or plain application state. */
export function createFilterSnapshot(input: string | Omit<FilterSnapshot, 'summary'>, fields: FieldSchema[], preset?: FilterPreset): FilterSnapshot {
  const { applied, visibleFields, search, presetId } = JSON.parse(typeof input === 'string' ? input : JSON.stringify(input))
  const snapshot: FilterSnapshot = { applied, visibleFields, search, presetId, summary: { tokens: [] } }
  const available = fields.filter(f => !f.disabled && f.capabilities.filterable && f.permissions.filterable)
  if (!snapshotChecks(() => available, {}).validSnapshot(snapshot)
    || (presetId !== undefined && presetId !== preset?.id)) throw new Error('invalid')
  snapshot.summary = buildFilterSummary(snapshot, fields, preset)
  return snapshot
}
