import { expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import B24Select from '../../src/runtime/components/Select.vue'
import FilterField from '../../src/runtime/components/FilterField.vue'
import { OperatorCodec, operators } from '../../src/runtime/utils/operatorCodec'
import { periods, periodBounds } from '../../src/runtime/utils/filterPeriod'
import { field } from '../fixtures/filter'
import type { EntityOption, FieldSchema, FilterOperator, FilterValue } from '../../src/runtime/types/filter'

function roundtrip(f: FieldSchema, op: FilterOperator, value: FilterValue) {
  const saved = OperatorCodec.encode(f, op, value)
  expect(OperatorCodec.decode(f, JSON.parse(JSON.stringify(saved)))).toEqual({ operator: op, value })
}

it('keeps false, null, zero, empty and absent separate', async () => {
  const f = field('title', 'Название', 'string')
  f.validation = { nullable: true }
  f.operators = ['=', 'empty', 'filled']
  roundtrip(f, '=', '')
  roundtrip(f, '=', null)
  roundtrip(f, 'empty', null)
  roundtrip(f, 'filled', null)
  roundtrip(field('flag', '', 'boolean'), '=', false)
  roundtrip(field('n', '', 'integer'), '=', 0)
  expect(() => OperatorCodec.encode(f, 'contains', 'x')).toThrow()
  const w = mount(FilterField, { props: { field: f } })
  await w.get('input').setValue('abc')
  expect(w.emitted('update:modelValue')?.[0]).toEqual([{ field: f.key, operator: '=', value: 'abc' }])
  await w.setProps({ field: { ...f, disabled: true, reason: 'Нет доступа' } })
  expect(w.text()).toContain('Нет доступа')
  expect(w.find('input').exists()).toBe(false)
})

it('checks numeric precision, min/max, range order and currency', () => {
  const f = field('price', '', 'decimal')
  f.operators = ['=', '!=', '<', '>', '<=', '>=', 'between']
  f.validation = { min: '0', max: '9007199254740993.000002' }
  const high = '9007199254740993.000002'
  for (const op of f.operators) roundtrip(f, op, op === 'between' ? { from: '0', to: high } : high)
  for (const bad of ['-1', high + '1', '1e5', '', 0]) expect(() => OperatorCodec.encode(f, '=', bad)).toThrow()
  expect(() => OperatorCodec.encode(f, 'between', { from: high, to: '9007199254740993.000001' })).toThrow()
  f.type = 'money'
  f.validation.currency = 'BYN'
  roundtrip(f, '=', { amount: '0.00', currency: 'BYN' })
  expect(() => OperatorCodec.encode(f, '=', { amount: '1', currency: 'USD' })).toThrow()
})

it('uses dynamic options, relation stub and ACL', () => {
  const f = field('region', '', 'enum')
  f.multiple = true
  f.operators = ['in']
  f.options = [{ label: 'A', value: 0 }, { label: 'B', value: '0' }]
  roundtrip(f, 'in', [0, '0'])
  f.options.pop()
  expect(() => OperatorCodec.encode(f, 'in', ['0'])).toThrow()
  f.permissions.filterable = false
  expect(operators(f)).toEqual([])
  const entity = field('contact', '', 'entity')
  roundtrip(entity, '=', { entityType: 'contact', id: '99999999999999999999' })
  expect(mount(FilterField, { props: { field: entity }, slots: { entity: 'QA' } }).text()).toContain('QA')
})

it('rejects invalid entity references on write and reopen', () => {
  const f = field('staff', '', 'entity')
  f.operators = ['=', 'in']
  const user = { entityType: 'user', id: 0 }
  roundtrip(f, '=', user)
  roundtrip(f, 'in', [{ ...user, all: true }])
  roundtrip(f, '=', { entityType: 'department', id: 1, recursive: true })
  for (const bad of [
    { ...user, id: '' }, { ...user, id: '  ' }, { ...user, id: Number.MAX_SAFE_INTEGER + 1 },
    { ...user, recursive: true }, { entityType: 'department', id: 1, all: true }
  ]) {
    expect(() => OperatorCodec.encode(f, '=', bad)).toThrow()
    expect(() => OperatorCodec.decode(f, { field: f.key, operator: 'in', value: [user, bad] })).toThrow()
  }
})

it('passes the draft operator mode to the entity slot without truncating a selection', async () => {
  const f = field('staff', '', 'entity')
  f.multiple = true
  f.operators = ['in', '=', 'notIn']
  const users = [1, 2].map(id => ({ entityType: 'user', id, label: String(id) }))
  let slot!: { multiple: boolean, value: EntityOption[], update: (items: EntityOption[]) => void }
  const w = mount(FilterField, {
    props: { field: f, modelValue: OperatorCodec.encode(f, 'in', users) },
    slots: {
      entity: (props: typeof slot) => {
        slot = props
        return 'QA'
      }
    }
  })
  expect(slot.multiple).toBe(true)
  const select = w.getComponent(B24Select)
  select.vm.$emit('update:modelValue', '=')
  await nextTick()
  expect(slot.multiple).toBe(false)
  expect(slot.value).toEqual([])
  slot.update(users)
  await nextTick()
  expect(w.emitted('invalid')?.at(-1)?.[0]).toBeTruthy()
  expect(w.emitted('update:modelValue')).toBeUndefined()
  slot.update([users[1]!])
  expect(w.emitted('update:modelValue')?.at(-1)?.[0]).toMatchObject({ operator: '=', value: users[1] })
  select.vm.$emit('update:modelValue', 'notIn')
  await nextTick()
  expect(slot.multiple).toBe(true)
  slot.update(users)
  expect(w.emitted('update:modelValue')?.at(-1)?.[0]).toMatchObject({ operator: 'notIn', value: users })
  slot.update([])
  expect(w.emitted('update:modelValue')?.at(-1)).toEqual([undefined])
})

it('roundtrips all periods except any which clears the condition', () => {
  expect(Object.keys(periods)).toHaveLength(22)
  for (const period of Object.keys(periods)) {
    const p = { period, timezone: 'Europe/Minsk', year: 2024, month: 2, quarter: 1, n: 5, start: '2024-02-29', end: '2024-03-01' }
    if (period === 'any') expect(periodBounds(p, 'ru')).toBeUndefined()
    else roundtrip(field('date', '', 'datetime'), '=', p)
  }
})

it('uses local midnight, week origin, leap day and valid N', () => {
  const p = { period: 'today', timezone: 'America/New_York' }
  for (const [date, hours] of [['2024-03-10', 23], ['2024-11-03', 25]] as const) {
    const { from, to } = periodBounds(p, 'en-US', new Date(date + 'T12:00Z'))!
    expect(Date.parse(to) - Date.parse(from)).toBe(hours * 3600000)
  }
  const now = new Date('2024-02-29T12:00Z')
  expect(periodBounds({ ...p, period: 'thisWeek' }, 'en-US', now)?.start).toBe('2024-02-25')
  expect(periodBounds({ ...p, period: 'thisWeek' }, 'ru-RU', now)?.start).toBe('2024-02-26')
  expect(periodBounds({ ...p, period: 'nextN', n: 1 }, 'ru', now)?.start).toBe('2024-03-01')
  for (const n of [0, -1, 1.5, NaN]) expect(() => periodBounds({ ...p, period: 'lastN', n }, 'ru')).toThrow()
  expect(() => periodBounds({ ...p, period: 'range', start: '2024-03-01', end: '2024-02-29' }, 'ru')).toThrow()
})

it('reports invalid drafts and resets on a type change', async () => {
  const f = field('price', '', 'decimal')
  const w = mount(FilterField, { props: { field: f } })
  await w.get('input').setValue('3.')
  expect(w.emitted('invalid')?.at(-1)?.[0]).toBeTruthy()
  expect(w.emitted('update:modelValue')).toBeUndefined()
  await w.get('input').setValue('3.14')
  expect(w.emitted('update:modelValue')?.at(-1)?.[0]).toMatchObject({ value: '3.14' })
  await w.setProps({ field: field('other', '', 'enum') })
  expect(w.text()).toContain('Нет вариантов')
  await w.setProps({ loading: true })
  expect(w.text()).toContain('Загрузка')
  await w.setProps({ loading: false, error: 'Повторите позже' })
  expect(w.get('[role="alert"]').text()).toBe('Повторите позже')
})
