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

/** Shared validation for provider options and stored references without labels. */
export function validEntityRef(option: EntityRef) {
  return typeof option.entityType === 'string' && !!option.entityType.trim()
    && (typeof option.id === 'number' ? Number.isSafeInteger(option.id) : typeof option.id === 'string' && !!option.id.trim())
    && (option.recursive === undefined || typeof option.recursive === 'boolean')
    && (option.all === undefined || typeof option.all === 'boolean')
    && (!option.recursive || option.entityType === 'department')
    && (!option.all || option.entityType === 'user')
}

/** Check that an enabled provider option has a label and a valid entity reference. */
export function selectable(option: EntityOption) {
  return !option.disabled && typeof option.label === 'string' && !!option.label.trim() && validEntityRef(option)
}

/** Toggle an option while respecting single selection, exclusive all-users selection and department recursion. */
export function toggleEntity(list: EntityOption[], item: EntityOption, multiple: boolean) {
  if (!selectable(item)) return list
  const remaining = list.filter(v => entityKey(v) !== entityKey(item))
  if (remaining.length !== list.length) return remaining
  if (item.all || !multiple) return [item]
  return [...remaining.filter(v => !v.all && !(v.entityType === 'department' && item.entityType === 'department' && v.id === item.id)), item]
}
