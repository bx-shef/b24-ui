import type { EntityOption, EntityRef, FieldSchema, FilterScope } from '../types/filter'

/** Identify a reference by entity type, ID, all-users flag and recursive department selection. */
export function entityKey(option: EntityRef) {
  return JSON.stringify([option.entityType, option.id, !!option.all, !!option.recursive])
}

/** Return a scope key for a filterable entity field, or undefined when the context or field is unusable. */
export function entityScope(field: FieldSchema, scope: FilterScope) {
  const keys = [scope.memberId, scope.install, scope.user, scope.context, scope.dataset, scope.revision]
  if (keys.some(k => !k?.trim()) || field.disabled || !field.permissions.filterable || !field.capabilities.filterable
    || field.type !== 'entity' || !field.operators.some(op => ['=', '!=', 'in', 'notIn'].includes(op))) return
  return JSON.stringify([...keys, field.key, field.entityType, field.multiple, field.operators])
}

/** Copy only transport fields, never labels, provider metadata or reactive objects. */
export function entityRef(option: EntityRef): EntityRef {
  const { entityType, id, recursive, all } = option
  const ref: EntityRef = { entityType, id }
  if (recursive !== undefined) ref.recursive = recursive
  if (all !== undefined) ref.all = all
  return ref
}

/** Shared validation for provider options and stored references without labels. */
export function validEntityRef(option: EntityRef, field?: FieldSchema) {
  const expected = field?.entityType
  if (expected && expected !== option.entityType
    && !(expected === 'user' && option.entityType === 'department' && field?.validation?.allowDepartments === true)) return false
  if (option.all && field?.validation?.allowAll === false) return false
  return typeof option.entityType === 'string' && !!option.entityType.trim()
    && (typeof option.id === 'number' ? Number.isSafeInteger(option.id) : typeof option.id === 'string' && !!option.id.trim())
    && (option.recursive === undefined || typeof option.recursive === 'boolean')
    && (option.all === undefined || typeof option.all === 'boolean')
    && (!option.recursive || option.entityType === 'department')
    && (!option.all || option.entityType === 'user')
}

/** Check that an enabled provider option has a label and a valid entity reference. */
export function selectable(option: EntityOption, field?: FieldSchema) {
  return !option.disabled && typeof option.label === 'string' && !!option.label.trim() && validEntityRef(option, field)
}

/** Toggle an option while respecting single selection, exclusive all-users selection and department recursion. */
export function toggleEntity(list: EntityOption[], item: EntityOption, multiple: boolean, field?: FieldSchema) {
  if (!selectable(item, field)) return list
  if (!multiple && list.length > 1) return [item]
  const remaining = list.filter(v => entityKey(v) !== entityKey(item))
  if (remaining.length !== list.length) return remaining
  if (item.all || !multiple) return [item]
  return [...remaining.filter(v => !v.all && !(v.entityType === 'department' && item.entityType === 'department' && v.id === item.id)), item]
}
