import { expect, it } from 'vitest'
import { useFilterPanel } from '../../src/runtime/composables/useFilterPanel'
import type { FieldSchema, FilterCondition, FilterGroup, FilterSnapshot, Query } from '../../src/runtime/types/filter'
import { createFilterLoader } from '../../src/runtime/utils/filter-page'
import { createFilterSnapshot } from '../../src/runtime/utils/filterSnapshot'
import { field, query } from '../fixtures/filter'

const amount = field('amount', 'Сумма', 'number')
amount.operators = ['=', 'between']
const bank = field('bank', 'Банк', 'enum')
bank.operators = ['=', 'in']
bank.options = [{ value: 'A', label: 'Банк A' }, { value: 'P', label: 'Банк P' }]
const active = field('active', 'Активность', 'boolean')
const fields = [amount, bank, active]
const product = [0, 99, 100, 499, 500, 501].flatMap(sum =>
  ['A', 'P'].flatMap(code => [true, false].map(enabled => ({
    [amount.key]: sum, [bank.key]: code, [active.key]: enabled
  }))))
const records = product.map((values, index) => ({ id: index + 1, values }))

// Exercise the real loader with a local source supporting the full matrix.
// The CRM v3 playground adapter does not advertise an inclusive between.
function select({ applied }: Query) {
  return records.filter(({ values }) => {
    const tests = applied.conditions.map((item) => {
      if (!('field' in item)) throw new Error('Unexpected nested expression')
      const actual = values[item.field]
      const value = item.value
      if (item.operator === '=') return value === actual
      if (item.operator === 'in' && Array.isArray(value)) return value.includes(actual!)
      if (item.operator === 'between' && value && typeof value === 'object' && 'from' in value) {
        return Number(actual) >= Number(value.from) && Number(actual) <= Number(value.to)
      }
      throw new Error('Unexpected operator')
    })
    return !tests.length || (applied.logic === 'and' ? tests.every(Boolean) : tests.some(Boolean))
  })
}

function input(field: FieldSchema, operator: FilterCondition['operator'], value: FilterCondition['value']): FilterCondition {
  return { field: field.key, operator, value }
}
const amounts = [
  undefined, null,
  input(amount, 'between', { from: 100, to: null }),
  input(amount, 'between', { from: null, to: 500 }),
  input(amount, 'between', { from: 100, to: 500 }),
  input(amount, 'between', { from: 500, to: 100 }),
  input(amount, '=', 0), input(amount, '=', 'текст')
]
const banks = [undefined, null, input(bank, '=', 'A'), input(bank, '=', 'P'), input(bank, 'in', ['A', 'P']), input(bank, '=', 'unknown')]
const states = [undefined, null, input(active, '=', true), input(active, '=', false)]

// Independent positional oracle. Four IDs per amount, two IDs per bank.
function expected(logic: FilterGroup['logic'], a: number, b: number, c: number) {
  return Array.from({ length: 24 }, (_, i) => i + 1).filter((id) => {
    const matches: boolean[] = []
    if (a === 4) matches.push(id >= 9 && id <= 20)
    if (a === 6) matches.push(id <= 4)
    if (b === 2) matches.push((id - 1) % 4 < 2)
    if (b === 3) matches.push((id - 1) % 4 >= 2)
    if (b === 4) matches.push(true)
    if (c >= 2) matches.push(id % 2 === (c === 2 ? 1 : 0))
    if (!matches.length) return true
    return logic === 'and' ? !matches.includes(false) : matches.includes(true)
  })
}

for (let index = 0; index < 384; index++) {
  const logic = index < 192 ? 'and' : 'or'
  const a = Math.floor(index / 24) % 8
  const b = Math.floor(index / 4) % 6
  const c = index % 4
  it('core-' + String(index + 1).padStart(3, '0'), async () => {
    // undefined = no editor. null = visible editor with no restriction.
    const values = [amounts[a], banks[b], states[c]]
    const visibleFields = fields.filter((_, i) => values[i] !== undefined).map(f => f.key)
    const conditions = values.filter((item): item is FilterCondition => !!item)
    const prior = createFilterSnapshot({ visibleFields, applied: { logic: 'and', conditions: [input(amount, '=', 99)] } }, fields)
    const commits: FilterSnapshot[] = []
    const props = { modelValue: prior, defaults: prior, fields }
    const panel = useFilterPanel(props, snapshot => commits.push(snapshot))
    const value: FilterSnapshot = { applied: { logic, conditions }, visibleFields, summary: { tokens: [] } }
    const valid = ![2, 3, 5, 7].includes(a) && b !== 5
    expect(panel.setValues(value)).toBe(valid)
    if (!valid) {
      expect(panel.getValues()).toEqual(prior)
      panel.replace(value)
      panel.apply()
      expect(commits).toHaveLength(0)
      panel.cancel()
    } else {
      panel.apply()
      expect(commits).toHaveLength(1)
    }
    const snapshot = commits[0] ?? prior
    const loader = createFilterLoader({
      list: async request => select(request),
      count: async request => String(select(request).length)
    })
    const result = await loader.load({ ...query, applied: snapshot.applied, select: fields.map(f => f.key), pageSize: 24 })
    const ids = valid ? expected(logic, a, b, c) : [5, 6, 7, 8]
    expect(result.status).toBe('success')
    if (result.status !== 'success') throw new Error('Expected rows')
    expect(result.data.items.map(row => row.id)).toEqual(ids)
    expect(result.data.count).toBe(String(ids.length))
    const reopened = createFilterSnapshot(JSON.stringify(snapshot), fields)
    expect(reopened.summary.tokens).toEqual(snapshot.summary.tokens)
    expect(reopened.visibleFields).toEqual(visibleFields)
    if (valid) {
      const labels = [a === 4 ? 'Сумма: 100–500' : a === 6 ? 'Сумма: 0' : '',
        ['', '', 'Банк: Банк A', 'Банк: Банк P', 'Банк: Один из (2)'][b],
        c === 2 ? 'Активность: Да' : c === 3 ? 'Активность: Нет' : ''].filter(Boolean)
      expect(reopened.summary.tokens.map(token => token.label)).toEqual(labels.map(label => logic === 'or' && labels.length > 1 ? 'ИЛИ ' + label : label))
    }
    const next = useFilterPanel({ ...props, modelValue: reopened }, snapshot => commits.push(snapshot))
    next.reset()
    const reset = commits.at(-1)!
    expect(reset.summary.tokens).toEqual([])
    expect(reset.visibleFields).toEqual(visibleFields)
    expect(select({ ...query, applied: reset.applied })).toHaveLength(24)
  })
}
