import type { Dataset, FieldKey, FieldSchema, FilterContext, FilterGroup, FilterScalar, FilterSchema, FilterValue, Query } from '../types/filter'

/** Reject an incomplete portal, installation, user or placement context before switching datasets. */
export function assertDatasetContext(context: FilterContext) {
  if (![context.memberId, context.install, context.user, context.context].every(v => typeof v === 'string' && v.trim())) {
    throw new Error('Missing dataset context')
  }
}

// Values can be Vue proxies. Copy each level so a draft editor cannot mutate the applied filter.
function copyValue(value: FilterValue): FilterValue {
  const scalar = (v: FilterScalar) => v && typeof v === 'object' ? { ...v } : v
  if (Array.isArray(value)) return value.map(scalar)
  if (value && typeof value === 'object' && 'from' in value) return { from: scalar(value.from), to: scalar(value.to) }
  return scalar(value)
}

/** Map a query to the target schema, reset pagination and report incompatible fields and operators. */
export function planDatasetChange(
  context: FilterContext, query: Query, current: FilterSchema, target: Dataset, schema: FilterSchema,
  mapping: Partial<Record<FieldKey, FieldKey>> = {}
) {
  assertDatasetContext(context)
  const scope = query.scope
  if (scope.memberId !== context.memberId || scope.install !== context.install || scope.user !== context.user
    || scope.context !== context.context || scope.dataset !== current.datasetId || scope.revision !== current.revision
    || !scope.dataset.trim() || !scope.revision.trim() || !target.id.trim() || !target.revision.trim() || target.disabled
    || schema.datasetId !== target.id || schema.revision !== target.revision || schema.version !== 1) {
    throw new Error('Dataset scope mismatch')
  }

  const issues = new Set<string>()
  const before = new Map(current.fields.map(f => [f.key, f]))
  const after = new Map(schema.fields.map(f => [f.key, f]))
  if (after.size !== schema.fields.length || before.size !== current.fields.length) throw new Error('Duplicate field key')
  function resolve(key: FieldKey, capability: 'sortable' | 'filterable' | 'displayable'): FieldSchema | undefined {
    const old = before.get(key)
    const field = after.get(mapping[key] ?? key)
    if (old && field && !field.disabled && field.permissions[capability] && field.capabilities[capability]
      && old.type === field.type && old.multiple === field.multiple && old.entityType === field.entityType
      && old.elementType === field.elementType) return field
    issues.add(key + ' · ' + capability)
  }
  function group(source: FilterGroup): FilterGroup {
    const conditions: FilterGroup['conditions'] = []
    for (const item of source.conditions) {
      if ('logic' in item) {
        const nested = group(item)
        if (nested.conditions.length) conditions.push(nested)
        continue
      }
      const field = resolve(item.field, 'filterable')
      if (!field) continue
      if (!field.operators.includes(item.operator)) issues.add(item.field + ' · ' + item.operator)
      else conditions.push({ ...item, field: field.key, value: copyValue(item.value) })
    }
    return { logic: source.logic, conditions }
  }
  const next: Query = {
    scope: { memberId: context.memberId, user: context.user, install: context.install, context: context.context, dataset: target.id, revision: target.revision },
    applied: group(query.applied),
    sorting: query.sorting.flatMap((sort) => {
      const field = resolve(sort.id, 'sortable')
      return field ? [{ ...sort, id: field.key }] : []
    }),
    select: [...new Set(query.select.flatMap((key) => {
      const field = resolve(key, 'displayable')
      return field ? [field.key] : []
    }))],
    pageIndex: 0,
    pageSize: query.pageSize
  }
  return { next, issues: [...issues] }
}
