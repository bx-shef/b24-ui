import { expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, reactive } from 'vue'
import FilterField from '../../src/runtime/components/FilterField.vue'
import { useFilterPanel } from '../../src/runtime/composables/useFilterPanel'
import { createFilterSnapshot } from '../../src/runtime/utils/filterSnapshot'
import { OperatorCodec } from '../../src/runtime/utils/operatorCodec'
import type { FieldType, FilterCondition, FilterPreset, FilterSnapshot, FilterValue } from '../../src/runtime/types/filter'
import { field, query, scope } from '../fixtures/filter'

function numeric(type: 'number' | 'integer' | 'decimal' | 'money', range: boolean) {
  const amount = field('amount', 'Сумма', type)
  if (type === 'money') amount.validation = { currency: 'BYN' }
  amount.operators = range ? ['between'] : ['=']
  const flag = field('flag', 'Активность', 'boolean')
  const fields = [amount, flag]
  const keep: FilterCondition = { field: flag.key, operator: '=', value: false }
  const modelValue = createFilterSnapshot({ applied: { logic: 'and', conditions: [keep] }, visibleFields: fields.map(f => f.key) }, fields)
  const sent: FilterSnapshot[] = []
  const panel = useFilterPanel({ fields, modelValue, defaults: modelValue }, v => sent.push(v))
  const wrapper = mount(defineComponent({
    setup: () => () => h(FilterField, {
      'field': amount,
      'modelValue': panel.condition(amount.key),
      'onUpdate:modelValue': (v?: FilterCondition) => panel.update(amount.key, v),
      'onInvalid': (reason?: string) => {
        panel.errors.value[amount.key] = reason
      }
    })
  }))
  async function enter(index: number, value: string, invalid: boolean) {
    await wrapper.findAll('input')[index]!.setValue(value)
    await nextTick()
    expect(panel.invalid.value).toBe(invalid)
    if (invalid) {
      panel.apply()
      expect(sent).toHaveLength(0)
    }
  }
  function finish() {
    expect(wrapper.findAll('input').every(el => el.element.value === '')).toBe(true)
    expect(panel.condition(amount.key)).toBeUndefined()
    expect(panel.draftSummary.value.tokens).toHaveLength(1)
    panel.apply()
    expect(sent.map(s => s.applied.conditions)).toEqual([[keep]])
    wrapper.unmount()
  }
  return { enter, finish }
}

for (const type of ['number', 'integer', 'decimal', 'money'] as const) {
  it(`clears invalid and previously valid ${type} without losing false`, async () => {
    const { enter, finish } = numeric(type, false)
    await enter(0, '100', false)
    await enter(0, 'bad', true)
    await enter(0, '0', false)
    await enter(0, '', false)
    await enter(0, 'bad', true)
    await enter(0, '', false)
    finish()
  })
  for (const first of [0, 1]) {
    for (const removed of [0, 1]) {
      it(`${type} range entered from index ${first}, cleared from index ${removed}`, async () => {
        const { enter, finish } = numeric(type, true)
        await enter(first, '100', true)
        await enter(first, '', false)
        await enter(first, first ? '100' : '0', true)
        await enter(1 - first, first ? '0' : '100', false)
        await enter(removed, '', true)
        await enter(1 - removed, '', false)
        finish()
      })
    }
  }
}

const cases: [FieldType, FilterValue, FilterValue][] = [
  ['string', 'first', 'second'],
  ['integer', 0, 2],
  ['number', 0, 2.5],
  ['decimal', '0', '2.5'],
  ['money', { amount: '0', currency: 'BYN' }, { amount: '25', currency: 'BYN' }],
  ['boolean', false, true],
  ['enum', 'first', 'second'],
  ['entity', { entityType: 'user', id: 1 }, { entityType: 'user', id: 2 }],
  ...(['date', 'datetime'] as const).map((type): [FieldType, FilterValue, FilterValue] =>
    [type, { period: 'today', timezone: 'UTC' }, { period: 'yesterday', timezone: 'UTC' }])
]

it.each(cases)('%s preserves independent editor, host and preset state', async (type, first, second) => {
  const f = field('value', 'Value', type)
  if (type === 'money') f.validation = { currency: 'BYN' }
  if (type === 'enum') f.options = ['first', 'second'].map(value => ({ value, label: value }))
  f.operators.push('empty')
  const fields = [f]
  const empty = createFilterSnapshot({ applied: { logic: 'and', conditions: [] }, visibleFields: [f.key] }, fields)
  const original = OperatorCodec.encode(f, '=', first)
  const changed = OperatorCodec.encode(f, '=', second)
  const preset: FilterPreset = {
    id: 'test', version: 1, revision: 1, name: 'Example', scope: { ...scope, kind: 'personal' },
    visibleFields: [f.key], applied: { logic: 'and', conditions: [original] }, permissions: { edit: true, delete: true }
  }
  const props = reactive({ fields, modelValue: empty, defaults: empty, inlinePreset: true, presets: [preset] })
  const sent: FilterSnapshot[] = []
  const panel = useFilterPanel(props, snapshot => sent.push(snapshot))
  const update = (condition?: FilterCondition) => panel.update(f.key, condition)
  update(original)
  expect(panel.condition(f.key)).toEqual(original)
  panel.cancel()
  expect(panel.condition(f.key)).toBeUndefined()
  update(original)
  update(OperatorCodec.encode(f, 'empty', null))
  expect(panel.condition(f.key)?.operator).toBe('empty')
  update(original)
  panel.setFields([])
  expect(panel.draftSummary.value.tokens).toHaveLength(1)
  panel.restoreFields()
  expect(panel.condition(f.key)).toEqual(original)
  update({ ...original, value: [] })
  expect(panel.invalid.value).toBe(true)
  panel.apply()
  expect(sent).toHaveLength(0)
  update()
  expect(panel.invalid.value).toBe(false)
  update({ ...original, value: [] })
  update(changed)
  expect(panel.invalid.value).toBe(false)
  panel.apply()
  expect(sent[0]!.applied.conditions).toEqual([changed])
  // A minimal host applies only submitted equality conditions to its two rows.
  function results(snapshot: FilterSnapshot) {
    const request = { ...query, select: [f.key], applied: snapshot.applied }
    return [first, second].filter(value => request.applied.conditions.every(c =>
      'field' in c && c.field === f.key && c.operator === '=' && JSON.stringify(c.value) === JSON.stringify(value)))
  }
  expect(results(sent[0]!)).toEqual([second])
  props.modelValue = createFilterSnapshot(JSON.stringify(sent[0]), fields)
  await nextTick()
  expect(panel.condition(f.key)).toEqual(changed)
  update()
  panel.apply()
  expect(sent[1]!.applied.conditions).toEqual([])
  expect(results(sent[1]!)).toEqual([first, second])
  expect(panel.setPreset(preset.id)).toBe(true)
  expect(panel.condition(f.key)).toEqual(original)
  update(changed)
  expect(panel.condition(f.key)).toEqual(changed)
  expect(preset.applied.conditions).toEqual([original])
  props.fields = [field('value', 'Other', type, 'crm.company')]
  props.modelValue = createFilterSnapshot({ applied: empty.applied, visibleFields: [props.fields[0]!.key] }, props.fields)
  await nextTick()
  expect(panel.getValues().applied.conditions).toEqual([])
  expect(panel.draftSummary.value.tokens).toEqual([])
})

it('rejects an unknown type even if the schema advertises equality', () => {
  const f = field('unknown', 'Unsupported', 'unknown')
  expect(() => OperatorCodec.encode(f, '=', 'value')).toThrow()
  expect(() => createFilterSnapshot({
    applied: { logic: 'and', conditions: [{ field: f.key, operator: '=', value: 'value' }] }, visibleFields: [f.key]
  }, [f])).toThrow()
})
