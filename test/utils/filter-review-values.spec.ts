import { expect, it } from 'vitest'
import { OperatorCodec } from '../../src/runtime/utils/operatorCodec'
import { createFilterSnapshot, snapshotChecks } from '../../src/runtime/utils/filterSnapshot'
import { field } from '../fixtures/filter'

it('risk-011 to 013: rechecks access, schema, JSON and preset identity', () => {
  const item = field('title', 'Имя', 'string')
  const applied = { logic: 'and', conditions: [OperatorCodec.encode(item, '=', 'Имя')] } as const
  const json = JSON.stringify({ applied, visibleFields: [item.key] })
  const snapshot = createFilterSnapshot(json, [item])
  const checks = snapshotChecks(() => item.permissions.filterable ? [item] : [], {})
  expect(checks.validSnapshot(snapshot)).toBe(true)
  item.permissions.filterable = false
  expect(checks.validSnapshot(snapshot)).toBe(false)
  expect(() => createFilterSnapshot(json, [item])).toThrow()
  item.permissions.filterable = true
  expect(() => createFilterSnapshot('{', [item])).toThrow()
  expect(() => createFilterSnapshot({ ...snapshot, applied: { logic: 'and', conditions: [snapshot.applied] }, presetId: 'other' }, [item])).toThrow()
  item.operators = ['contains']
  expect(() => createFilterSnapshot(json, [item])).toThrow()
})

it('risk-014 to 016: preserves nullable, whitespace and Unicode literals through JSON', () => {
  const item = field('title', 'Имя', 'string')
  item.validation = { nullable: true }
  item.operators = ['=', 'empty', 'filled']
  for (const value of [null, '', '   ', 'Текст «тест»\n"пример" 🧪']) {
    const condition = OperatorCodec.encode(item, '=', value)
    const json = JSON.stringify({ visibleFields: [], applied: { logic: 'and', conditions: [condition] } })
    expect(createFilterSnapshot(json, [item]).applied.conditions).toEqual([condition])
  }
  const rows = [null, '', ' ', 'пример']
  const sets = (['empty', 'filled'] as const).map((operator) => {
    const condition = OperatorCodec.encode(item, operator, null)
    return rows.filter(value => (value == null || value === '') === (condition.operator === 'empty'))
  })
  expect(sets).toEqual([[null, ''], [' ', 'пример']])
})

it('risk-018: displays the currency at zero and rejects absent and disallowed currencies', () => {
  const price = field('price', 'Сумма', 'money')
  price.validation = { currency: 'BYN' }
  const condition = OperatorCodec.encode(price, '=', { amount: '0.00', currency: 'BYN' })
  const model = { visibleFields: [price.key], applied: { logic: 'and' as const, conditions: [condition] } }
  expect(createFilterSnapshot(model, [price]).summary.tokens[0]?.label).toBe('Сумма: 0.00 BYN')
  for (const currency of [undefined, 'USD']) {
    const json = JSON.stringify(model, (key, value) => key === 'currency' ? currency : value)
    expect(() => createFilterSnapshot(json, [price])).toThrow()
  }
})

it('risk-020 and 021: rejects duplicates and preserves equal IDs of distinct entity types', () => {
  const staff = field('staff', 'Команда', 'entity')
  staff.operators = ['in']
  const user = { entityType: 'user', id: 1 }
  const department = { entityType: 'department', id: 1 }
  const both = OperatorCodec.encode(staff, 'in', [user, department])
  expect(OperatorCodec.decode(staff, JSON.parse(JSON.stringify(both))).value).toEqual([user, department])
  expect(() => OperatorCodec.encode(staff, 'in', [user, { ...user }])).toThrow()
  expect(() => OperatorCodec.encode(staff, 'in', [])).toThrow()
  const bank = field('bank', 'Банк', 'enum')
  bank.operators = ['in']
  bank.options = [{ value: 'A', label: 'A' }]
  expect(() => OperatorCodec.encode(bank, 'in', ['A', 'A'])).toThrow()
})

it('risk-022: allows unsupported types only with a matching host validator', () => {
  const item = field('external', 'Другое', 'unknown')
  const condition = { field: item.key, operator: '=' as const, value: 'ok' }
  expect(snapshotChecks(() => [item], {}).allowed(condition)).toBe(false)
  const custom = snapshotChecks(() => [item], { validateCustomCondition: (_, c) => c.value === 'ok' })
  expect(custom.allowed(condition)).toBe(true)
  expect(custom.allowed({ ...condition, value: 'other' })).toBe(false)
  expect(custom.allowed({ ...condition, operator: '!=' })).toBe(false)
})
