import { expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import B24Select from '../../src/runtime/components/Select.vue'
import FilterField from '../../src/runtime/components/FilterField.vue'
import { OperatorCodec, operators } from '../../src/runtime/utils/operatorCodec'
import { periods, periodBounds } from '../../src/runtime/utils/filterPeriod'
import { createPresetStore } from '../../src/runtime/utils/presetStore'
import { field, scope } from '../fixtures/filter'
import type { EntityOption, FieldSchema, FilterCondition, FilterOperator, FilterValue } from '../../src/runtime/types/filter'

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
  const refs = [1, 2].map(id => ({ entityType: 'user', id }))
  const users = refs.map(item => ({ ...item, label: String(item.id) }))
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
  expect(w.emitted('update:modelValue')?.at(-1)?.[0]).toEqual({ field: f.key, operator: '=', value: refs[1] })
  select.vm.$emit('update:modelValue', 'notIn')
  await nextTick()
  expect(slot.multiple).toBe(true)
  slot.update(users)
  expect(w.emitted('update:modelValue')?.at(-1)?.[0]).toEqual({ field: f.key, operator: 'notIn', value: refs })
  slot.update([])
  expect(w.emitted('update:modelValue')?.at(-1)).toEqual([undefined])
})

it('keeps entity labels in the editor and stores only references in a personal preset', async () => {
  const f = field('contact', 'Контакт', 'entity')
  f.entityType = 'contact'
  const ref = { entityType: 'contact', id: '9007199254740993' }
  const option = { ...ref, label: 'Контакт QA', hasChildren: false, disabled: false, metadata: 'private' }
  let slot!: { value: EntityOption[], update: (items: EntityOption[]) => void }
  const w = mount(FilterField, {
    props: { field: f },
    slots: {
      entity: (props: typeof slot) => {
        slot = props
        return props.value[0]?.label ?? ''
      }
    }
  })
  slot.update([option])
  const condition = w.emitted<[FilterCondition]>('update:modelValue')![0]![0]
  expect(condition.value).toStrictEqual(ref)
  expect(OperatorCodec.decode(f, { ...condition, value: option }).value).toStrictEqual(ref)
  await w.setProps({ modelValue: structuredClone(condition) })
  expect(w.text()).toContain(option.label)
  let stored: string | null = null
  const store = createPresetStore({
    scope, schema: { version: 1, datasetId: scope.dataset, revision: scope.revision, fields: [f] },
    storage: { getItem: () => stored, setItem: (_, value) => { stored = value } },
    titles: ['QA'], allow: () => true
  })
  const saved = await store.save({
    version: 1, revision: 0, scope: { ...scope, kind: 'personal' }, name: 'QA', id: 'qa',
    visibleFields: [f.key], applied: { logic: 'and', conditions: [condition] },
    permissions: { edit: true, delete: true }
  }, 0)
  expect(saved.applied.conditions).toEqual([condition])
  expect(stored).not.toContain(option.label)
  await w.setProps({ modelValue: undefined })
  await w.setProps({ modelValue: condition, field: { ...f, options: [{ value: ref, label: 'Новое имя' }] } })
  expect(slot.value[0]?.label).toBe('Новое имя')
})

it('validates the target type and preserves explicitly allowed staff and mixed references', () => {
  const f = field('link', '', 'entity')
  f.operators = ['=', 'in']
  const contact = { id: 1, entityType: 'contact' }
  const company = { id: 1, entityType: 'company' }
  const department = { id: 1, entityType: 'department', recursive: true }
  const all = { id: 'all', entityType: 'user', all: true }
  roundtrip(f, 'in', [contact, company])
  f.entityType = 'contact'
  for (const bad of [company, department, all]) {
    expect(() => OperatorCodec.encode(f, '=', bad)).toThrow()
    expect(() => OperatorCodec.decode(f, { field: f.key, operator: 'in', value: [contact, bad] })).toThrow()
  }
  f.entityType = 'user'
  f.validation = { allowAll: false }
  expect(() => OperatorCodec.encode(f, '=', department)).toThrow()
  expect(() => OperatorCodec.encode(f, '=', all)).toThrow()
  f.validation = { allowDepartments: true, allowAll: true }
  roundtrip(f, '=', all)
  roundtrip(f, 'in', [department, { id: 0, entityType: 'user' }])
  expect(() => OperatorCodec.encode(f, 'in', [all, department])).toThrow()
})

it('compares small native numbers without losing decimal and currency precision', async () => {
  const f = field('ratio', '', 'number')
  f.operators = ['=', 'between']
  f.validation = { min: 1e-7, max: '2e-7' }
  roundtrip(f, 'between', { from: 1e-7, to: 2e-7 })
  const w = mount(FilterField, { props: { field: f, modelValue: OperatorCodec.encode(f, 'between', { from: 1e-7, to: 2e-7 }) } })
  await w.findAll('input')[1]!.setValue('1.5e-7')
  expect(w.emitted('update:modelValue')?.at(-1)?.[0]).toMatchObject({ value: { from: 1e-7, to: 1.5e-7 } })
  w.unmount()
  for (const v of [0, 2.1e-7]) expect(() => OperatorCodec.encode(f, '=', v)).toThrow()
  expect(() => OperatorCodec.encode(f, 'between', { from: 2e-7, to: 1e-7 })).toThrow()
  f.type = 'integer'
  f.validation = { min: -1e-7, max: 2e-7 }
  roundtrip(f, '=', 0)
  expect(() => OperatorCodec.encode(f, '=', 1e-7)).toThrow()
  f.type = 'money'
  f.validation = { currency: 'BYN', max: '9007199254740993.0000001' }
  roundtrip(f, '=', { amount: '9007199254740993.0000001', currency: 'BYN' })
  expect(() => OperatorCodec.encode(f, '=', { amount: '9007199254740993.0000002', currency: 'BYN' })).toThrow()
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
