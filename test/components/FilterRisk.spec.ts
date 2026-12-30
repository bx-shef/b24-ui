import { nextTick, reactive } from 'vue'
import { expect, it } from 'vitest'
import { useFilterPanel } from '../../src/runtime/composables/useFilterPanel'
import type { FilterExpression, FilterGroup, FilterSnapshot } from '../../src/runtime/types/filter'
import { createFilterSnapshot } from '../../src/runtime/utils/filterSnapshot'
import { field } from '../fixtures/filter'

const amount = field('amount', 'Сумма', 'number')
amount.operators = ['>=', '<']
const bank = field('bank', 'Банк', 'enum')
bank.options = ['A', 'P'].map(value => ({ value, label: value }))
const fields = [amount, bank]
const low = { field: amount.key, operator: '>=', value: 100 } as const
const high = { field: amount.key, operator: '<', value: 500 } as const
const a = { field: bank.key, operator: '=', value: 'A' } as const
const p = { ...a, value: 'P' }
const and = (...conditions: FilterExpression[]): FilterGroup => ({ logic: 'and', conditions })
const or = (...conditions: FilterExpression[]): FilterGroup => ({ logic: 'or', conditions })
const data = [0, 99, 100, 499, 500, 501].flatMap(sum =>
  ['A', 'P'].flatMap(code => [true, false].map(enabled => ({ sum, code, enabled }))))

function size(snapshot: FilterSnapshot) {
  return data.filter(({ sum, code }) => {
    function matches(item: FilterExpression): boolean {
      if ('conditions' in item) {
        return item.logic === 'and' ? item.conditions.every(matches) : item.conditions.some(matches)
      }
      if (item.field === bank.key) return code === item.value
      if (item.operator === '>=') return sum >= Number(item.value)
      if (item.operator === '<') return sum < Number(item.value)
      throw new Error('Unexpected operator')
    }
    return matches(snapshot.applied)
  }).length
}

function setup(applied = and(low, high)) {
  const initial = { visibleFields: [amount.key, bank.key], applied }
  const modelValue = createFilterSnapshot(JSON.stringify(initial), fields)
  const props = reactive({ fields, defaults: modelValue, modelValue })
  const panel = useFilterPanel(props, (value) => {
    props.modelValue = createFilterSnapshot(JSON.stringify(value), fields)
  })
  const remove = async (index: number) => {
    panel.remove(panel.summary.value.tokens[index]!)
    await nextTick()
  }
  return { panel, props, remove }
}

it('risk-001', async () => {
  const { panel, props, remove } = setup()
  expect(size(props.modelValue)).toBe(8)
  await remove(0)
  expect(size(props.modelValue)).toBe(16)
  expect(panel.summary.value.tokens.map(t => t.label)).toEqual(['Сумма: < 500'])
})

it('risk-002', async () => {
  const { panel, props, remove } = setup()
  await remove(1)
  expect(size(props.modelValue)).toBe(16)
  expect(panel.summary.value.tokens.map(t => t.label)).toEqual(['Сумма: >= 100'])
})

it('risk-003', async () => {
  const { panel, props, remove } = setup()
  await remove(0)
  await remove(0)
  expect(size(props.modelValue)).toBe(24)
  expect(panel.summary.value.tokens).toEqual([])
})

it('risk-004', async () => {
  const { panel, props, remove } = setup(and(high, low))
  panel.move(0, 1)
  panel.apply()
  await nextTick()
  expect(props.modelValue.visibleFields).toEqual([bank.key, amount.key])
  expect(size(props.modelValue)).toBe(8)
  expect(panel.summary.value.tokens.map(t => t.label)).toEqual(['Сумма: < 500', 'Сумма: >= 100'])
  await remove(0)
  expect(props.modelValue.applied).toEqual(and(low))
  expect(size(props.modelValue)).toBe(16)
})

it('risk-005', async () => {
  const { panel, props, remove } = setup(and(and(low, high)))
  expect(size(props.modelValue)).toBe(8)
  expect(panel.summary.value.tokens.map(t => t.label)).toEqual(['(Сумма: >= 100 И Сумма: < 500)'])
  await remove(0)
  expect(size(props.modelValue)).toBe(24)
})

it('risk-006', async () => {
  const { panel, props, remove } = setup(and(or(a, p), high))
  expect(size(props.modelValue)).toBe(16)
  expect(panel.summary.value.tokens.map(t => t.label)).toEqual(['(Банк: A ИЛИ Банк: P)', 'Сумма: < 500'])
  await remove(1)
  expect(props.modelValue.applied).toEqual(and(or(a, p)))
  expect(size(props.modelValue)).toBe(24)
})

it('risk-007', async () => {
  const { panel, props, remove } = setup(or(a, and(p, high)))
  expect(size(props.modelValue)).toBe(20)
  expect(panel.summary.value.tokens.map(t => t.label)).toEqual(['ИЛИ Банк: A', 'ИЛИ (Банк: P И Сумма: < 500)'])
  await remove(0)
  expect(props.modelValue.applied).toEqual(or(and(p, high)))
  expect(size(props.modelValue)).toBe(8)
})
