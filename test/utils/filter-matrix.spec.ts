import { describe, expect, it } from 'vitest'
import type { FieldSchema, FilterOperator, FilterPeriod, FilterValue } from '../../src/runtime/types/filter'
import { OperatorCodec, operators } from '../../src/runtime/utils/operatorCodec'
import { periodBounds } from '../../src/runtime/utils/filterPeriod'
import { field } from '../fixtures/filter'

const timezone = 'Europe/Minsk'
const now = new Date('2024-12-30T22:15:00Z')

describe('calendar period boundaries', () => {
  const cases: [FilterPeriod, string, string][] = [
    [{ period: 'yesterday', timezone }, '2024-12-30', '2024-12-31'],
    [{ period: 'today', timezone }, '2024-12-31', '2025-01-01'],
    [{ period: 'tomorrow', timezone }, '2025-01-01', '2025-01-02'],
    [{ period: 'previousWeek', timezone }, '2024-12-23', '2024-12-30'],
    [{ period: 'thisWeek', timezone }, '2024-12-30', '2025-01-06'],
    [{ period: 'nextWeek', timezone }, '2025-01-06', '2025-01-13'],
    [{ period: 'previousMonth', timezone }, '2024-11-01', '2024-12-01'],
    [{ period: 'thisMonth', timezone }, '2024-12-01', '2025-01-01'],
    [{ period: 'nextMonth', timezone }, '2025-01-01', '2025-02-01'],
    [{ period: 'thisQuarter', timezone }, '2024-10-01', '2025-01-01'],
    [{ period: 'last7', timezone }, '2024-12-25', '2025-01-01'],
    [{ period: 'last30', timezone }, '2024-12-02', '2025-01-01'],
    [{ period: 'last60', timezone }, '2024-11-02', '2025-01-01'],
    [{ period: 'last90', timezone }, '2024-10-03', '2025-01-01'],
    [{ period: 'lastN', timezone, n: 1 }, '2024-12-31', '2025-01-01'],
    [{ period: 'nextN', timezone, n: 2 }, '2025-01-01', '2025-01-03'],
    [{ period: 'month', timezone, year: 2024, month: 2 }, '2024-02-01', '2024-03-01'],
    [{ period: 'quarter', timezone, year: 2024, quarter: 4 }, '2024-10-01', '2025-01-01'],
    [{ period: 'year', timezone, year: 2024 }, '2024-01-01', '2025-01-01'],
    [{ period: 'exact', timezone, start: '2024-02-29' }, '2024-02-29', '2024-03-01'],
    [{ period: 'range', timezone, start: '2024-12-31', end: '2024-12-31' }, '2024-12-31', '2025-01-01']
  ]

  it.each(cases)('resolves %j to [%s, %s)', (period, start, endExclusive) => {
    expect(periodBounds(period, 'ru-RU', now)).toEqual({
      start, endExclusive,
      from: new Date(start + 'T00:00:00+03:00').toISOString(),
      to: new Date(endExclusive + 'T00:00:00+03:00').toISOString()
    })
  })

  it('interprets a range as inclusive calendar dates across a DST transition', () => {
    expect(periodBounds({
      period: 'range', timezone: 'America/New_York',
      start: '2024-03-09', end: '2024-03-11'
    }, 'en-US', now)).toEqual({
      start: '2024-03-09', endExclusive: '2024-03-12',
      from: '2024-03-09T05:00:00.000Z', to: '2024-03-12T04:00:00.000Z'
    })
  })

  it.each<FilterPeriod>([
    { period: 'unknown', timezone },
    { period: 'today', timezone: '' },
    { period: 'today', timezone: 'Invalid/Zone' },
    { period: 'lastN', timezone },
    { period: 'nextN', timezone, n: Infinity },
    { period: 'month', timezone, year: 2024, month: 13 },
    { period: 'quarter', timezone, year: 2024, quarter: 0 },
    { period: 'year', timezone, year: 0 },
    { period: 'exact', timezone, start: '2023-02-29' },
    { period: 'range', timezone, start: '2024-12-31', end: '2024-12-29' }
  ])('rejects invalid period %j in the resolver and both codec directions', (period) => {
    const schema = field('date', 'Date', 'date')
    expect(() => periodBounds(period, 'ru-RU', now)).toThrow()
    expect(() => OperatorCodec.encode(schema, '=', period)).toThrow()
    expect(() => OperatorCodec.decode(schema, { field: schema.key, operator: '=', value: period })).toThrow()
  })

  it('returns no interval for any date and rejects storing it as a condition', () => {
    const period = { period: 'any', timezone }
    expect(periodBounds(period, 'ru-RU', now)).toBeUndefined()
    expect(() => OperatorCodec.encode(field('date', 'Date', 'date'), '=', period)).toThrow()
  })
})

describe('typed filter values', () => {
  const numericOperators: FilterOperator[] = ['=', '!=', '>', '>=', '<', '<=', 'between']
  const number = { ...field('number', 'Amount', 'number'), operators: numericOperators, validation: { min: '-1e-6', max: '1e21' } }
  const integer = { ...field('integer', 'ID', 'integer'), operators: numericOperators }
  const decimal = { ...field('decimal', 'Amount', 'decimal'), operators: numericOperators, validation: { min: '-0.00003', max: '0.00004' } }
  const money = { ...field('money', 'Amount', 'money'), operators: numericOperators, validation: { currencies: ['BYN', 'USD'] } }
  const options = {
    ...field('enum', 'Option', 'enum'), operators: ['=', '!=', 'in', 'notIn'] as FilterOperator[],
    options: [{ label: 'Available', value: 0 }, { label: 'Disabled', value: 1, disabled: true }]
  }
  const staff = {
    ...field('staff', 'Staff', 'entity'), entityType: 'user', operators: ['=', 'in', 'exists'] as FilterOperator[],
    validation: { allowDepartments: true, allowAll: false }
  }

  const string = { ...field('string', 'Title', 'string'), operators: ['=', 'contains', 'empty', 'filled'] as FilterOperator[], validation: { nullable: true } }
  const boolean = field('boolean', 'Flag', 'boolean')

  const accepted: [FieldSchema, FilterOperator, FilterValue][] = [
    [string, 'contains', '0'],
    [string, '=', null],
    [string, 'filled', null],
    [boolean, '=', false],
    [number, 'between', { from: -1e-7, to: 1e21 }],
    [number, '=', 1e21],
    [integer, '=', Number.MAX_SAFE_INTEGER],
    [decimal, 'between', { from: '-0.000030', to: '0.000040' }],
    [money, 'between', { from: { amount: '-1.2', currency: 'BYN' }, to: { amount: '0.0', currency: 'BYN' } }],
    [options, 'notIn', [0]],
    [staff, 'in', [{ entityType: 'department', id: 1, recursive: true }, { entityType: 'user', id: '2' }]],
    [staff, 'exists', false]
  ]

  it.each(accepted)('roundtrips a typed value for %s', (schema, operator, value) => {
    const condition = OperatorCodec.encode(schema, operator, value)
    expect(OperatorCodec.decode(schema, JSON.parse(JSON.stringify(condition)))).toEqual({ operator, value })
  })

  const rejected: typeof accepted = [
    [string, '=', 0],
    [string, 'filled', ''],
    [boolean, '=', 0],
    [number, '=', -1e-5],
    [number, '=', Infinity],
    [number, 'between', { from: 1e20, to: 1e19 }],
    [integer, '=', 1.1],
    [integer, '=', Number.MAX_SAFE_INTEGER + 1],
    [decimal, '=', '-0.000031'],
    [decimal, 'between', { from: '-0.00001', to: '-0.00002' }],
    [money, 'between', { from: { amount: '0', currency: 'BYN' }, to: { amount: '4', currency: 'USD' } }],
    [options, '=', 1],
    [options, 'in', [0, 1]],
    [options, 'in', []],
    [staff, '=', { entityType: 'contact', id: 1 }],
    [staff, 'in', [{ entityType: 'user', id: 1, all: true }]],
    [staff, 'exists', 0]
  ]

  it.each(rejected)('rejects an invalid typed value for %s on encode and decode', (schema, operator, value) => {
    expect(() => OperatorCodec.encode(schema, operator, value)).toThrow()
    expect(() => OperatorCodec.decode(schema, { field: schema.key, operator, value })).toThrow()
  })

  it('revalidates already saved values after operator or access changes', () => {
    const condition = OperatorCodec.encode(number, '=', 0)
    const changed = [
      { ...number, disabled: true },
      { ...number, permissions: { ...number.permissions, filterable: false } },
      { ...number, capabilities: { ...number.capabilities, filterable: false } }
    ]
    for (const schema of changed) {
      expect(operators(schema)).toEqual([])
      expect(() => OperatorCodec.decode(schema, condition)).toThrow()
    }
    expect(() => OperatorCodec.decode({ ...number, operators: ['>'] }, condition)).toThrow()
    expect(() => OperatorCodec.decode({ ...number, key: 'other.number' }, condition)).toThrow()
  })
})
