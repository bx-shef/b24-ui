import type { FieldSchema, FilterCondition, FilterOperator, FilterScalar, FilterValue } from '../types/filter'
import { validEntityRef } from './entitySelection'
import { periodBounds } from './filterPeriod'

const numeric = ['=', '!=', '>', '<', '>=', '<=', 'between']
/** Operations that each built-in editor knows how to represent. */
export const editorRegistry = {
  string: ['=', '!=', 'contains'], number: numeric, integer: numeric, decimal: numeric, money: numeric,
  date: ['='], datetime: ['='], enum: ['=', '!=', 'in', 'notIn'], boolean: ['=', '!='],
  entity: ['=', '!=', 'in', 'notIn', 'exists'], unknown: []
} satisfies Record<FieldSchema['type'], string[]>

/** Operator captions used in the Russian filter editor. */
export const labels: Record<FilterOperator, string> = {
  '=': 'Точно', '!=': 'Не равно', '>': 'Больше чем', '<': 'Меньше чем', '>=': 'Не меньше', '<=': 'Не больше',
  'between': 'Диапазон', 'in': 'Один из', 'notIn': 'Кроме', 'contains': 'Содержит', 'empty': 'Не заполнено', 'filled': 'Заполнено', 'exists': 'Наличие связи'
}

/** Intersect the editor operations with this field’s capabilities, permissions and declared operators. */
export function operators(field: FieldSchema) {
  if (field.disabled || !field.capabilities.filterable || !field.permissions.filterable || field.type === 'unknown') return []
  const allowed: string[] = editorRegistry[field.type] ?? []
  return field.operators.filter(op => op === 'empty' || op === 'filled' || allowed.includes(op))
}

/** Return the allowed currency codes supplied by the field schema. */
export function currencies(field: FieldSchema): string[] {
  const codes = field.validation?.currencies ?? [field.validation?.currency]
  return Array.isArray(codes) ? codes.filter(code => typeof code === 'string' && code.trim()) : []
}

function decimal(value: unknown) {
  if (typeof value !== 'string' || !/^-?\d+(?:\.\d+)?$/.test(value)) throw new Error('Введите число')
  return value
}

function compare(a: string, b: string) {
  const [x, xf = ''] = decimal(a).split('.')
  const [y, yf = ''] = decimal(b).split('.')
  const scale = Math.max(xf.length, yf.length)
  return BigInt(x + xf.padEnd(scale, '0')) - BigInt(y + yf.padEnd(scale, '0'))
}

function amount(field: FieldSchema, v: FilterScalar) {
  let raw: string
  if (field.type === 'money') {
    if (!v || typeof v !== 'object' || !('amount' in v) || !currencies(field).includes(v.currency)) throw new Error('Проверьте валюту')
    raw = decimal(v.amount)
  } else if (field.type === 'decimal') raw = decimal(v)
  else {
    if (typeof v !== 'number' || !Number.isFinite(v) || (field.type === 'integer' && !Number.isSafeInteger(v))) throw new Error('Недопустимое число')
    raw = String(v)
  }
  const { min, max } = field.validation ?? {}
  if ((min != null && compare(raw, String(min)) < 0n) || (max != null && compare(raw, String(max)) > 0n)) throw new Error('Значение вне допустимых границ')
  return raw
}

function check(field: FieldSchema, op: FilterOperator, value: FilterValue, locale: string) {
  if (!operators(field).includes(op)) throw new Error(field.reason || 'Операция недоступна')
  if (op === 'filled' || op === 'empty') {
    if (value === null) return
  } else if (op === 'between') {
    if (value && typeof value === 'object' && 'from' in value) {
      const { from, to } = value
      if (from && to && typeof from === 'object' && typeof to === 'object' && 'currency' in from && 'currency' in to && from.currency !== to.currency) throw new Error('Разные валюты')
      if (compare(amount(field, from), amount(field, to)) > 0n) throw new Error('Начало больше конца')
      return
    }
  } else if (value === null && field.validation?.nullable === true && ['=', '!='].includes(op)) return
  else if (field.type === 'boolean' || op === 'exists') {
    if (typeof value === 'boolean') return
  } else if (field.type === 'enum' || field.type === 'entity') {
    const many = op === 'in' || op === 'notIn'
    if (many !== Array.isArray(value)) throw new Error('Проверьте количество значений')
    const values = Array.isArray(value) ? value : [value]
    if (values.length && values.every(item => field.type === 'enum'
      ? field.options?.some(option => !option.disabled && Object.is(option.value, item))
      : item && typeof item === 'object' && 'id' in item && validEntityRef(item) && (!item.all || values.length === 1))) return
  } else if (field.type === 'string') {
    if (typeof value === 'string') return
  } else if (field.type === 'date' || field.type === 'datetime') {
    if (value && typeof value === 'object' && 'period' in value && periodBounds(value, locale)) return
  } else if (!Array.isArray(value) && !(value && typeof value === 'object' && 'from' in value)) {
    amount(field, value)
    return
  }
  throw new Error('Значение не соответствует полю')
}

/** Validate values when encoding or reopening a condition. Preserve typed values for the provider. */
export const OperatorCodec = {
  encode(field: FieldSchema, operator: FilterOperator, value: FilterValue, locale = 'ru-RU'): FilterCondition {
    check(field, operator, value, locale)
    return { field: field.key, operator, value }
  },
  decode(field: FieldSchema, condition: FilterCondition, locale = 'ru-RU') {
    if (condition.field !== field.key) throw new Error('Поле изменилось')
    const { operator, value } = condition
    check(field, operator, value, locale)
    return { operator, value }
  }
}
