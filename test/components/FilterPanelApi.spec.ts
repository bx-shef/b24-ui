import { shallowMount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import FilterPanel from '../../src/runtime/components/FilterPanel.vue'
import FilterTrigger from '../../src/runtime/components/FilterTrigger.vue'
import { buildFilterSummary, createFilterSnapshot } from '../../src/runtime/utils/filterSnapshot'
import type { FilterPreset, FilterSnapshot } from '../../src/runtime/types/filter'
import { query, schema, scope } from '../fixtures/filter'

const preset: FilterPreset = {
  version: 1, revision: 1, scope: { ...scope, kind: 'personal' }, name: 'Minimum', id: 'p',
  permissions: { edit: true, delete: true }, visibleFields: query.select, applied: query.applied
}
const title = { field: 'crm.deal.title', operator: '=', value: 'test' } as const
function setup() {
  const modelValue: FilterSnapshot = { applied: query.applied, visibleFields: query.select, summary: { tokens: [] } }
  const wrapper = shallowMount(FilterPanel, {
    props: { modelValue, defaults: modelValue, fields: schema.fields, presets: [preset] }
  })
  return { wrapper, api: wrapper.vm, modelValue }
}

it('edits a detached draft and cancels once on close', () => {
  const { wrapper, api, modelValue } = setup()
  api.open()
  api.open()
  const next = { ...modelValue, search: 'test' }
  expect(api.setValues(next)).toBe(true)
  next.search = 'changed'
  api.getValues().visibleFields.length = 0
  expect(api.getValues()).toEqual({ ...modelValue, search: 'test' })
  api.close()
  api.close()
  expect(api.getValues()).toEqual(modelValue)
  expect(wrapper.emitted('show')).toEqual([[]])
  expect(wrapper.emitted('blur')).toEqual([['cancel']])
  expect(wrapper.emitted('cancel')).toEqual([[]])
  expect(wrapper.emitted('apply')).toBeUndefined()
})

it('extends the selected preset without writing it and restores the same summary', () => {
  const { wrapper, api } = setup()
  api.open()
  expect(api.setPreset('missing')).toBe(false)
  expect(api.setPreset('p')).toBe(true)
  expect(wrapper.emitted('preset-select')).toEqual([['p']])
  expect(api.extendFilter([title])).toBe(true)
  const draft = api.getValues()
  expect(draft.applied.conditions).toEqual([query.applied, title])
  expect(draft.summary).toEqual(buildFilterSummary(draft, schema.fields, preset))
  expect(api.extendFilter([{ ...title, value: 'new' }, { ...title, field: 'demo.hidden' }])).toBe(false)
  expect(api.getValues()).toEqual(draft)
  expect(wrapper.emitted('apply')).toBeUndefined()
  api.apply()
  expect(wrapper.emitted('before-apply')).toEqual([[draft, 'apply']])
  expect(wrapper.emitted('apply')).toEqual([[draft, 0]])
  expect(wrapper.emitted('blur')).toEqual([['apply']])
  expect(wrapper.emitted('cancel')).toBeUndefined()
})

it('clears once with optional search retention and cancels pending debounce', () => {
  vi.useFakeTimers()
  try {
    const { wrapper, api, modelValue } = setup()
    api.open()
    wrapper.getComponent(FilterTrigger).vm.$emit('update:search', 'text')
    expect(wrapper.emitted('search-input')).toEqual([['text']])
    api.reset({ keepSearch: true })
    vi.runAllTimers()
    const empty = { ...modelValue, applied: { logic: 'and', conditions: [] } }
    const kept = { ...empty, search: 'text' }
    expect(wrapper.emitted('before-apply')).toEqual([[kept, 'clear']])
    expect(wrapper.emitted('clear')).toEqual([[kept]])
    expect(wrapper.emitted('apply')).toEqual([[kept, 0]])
    expect(wrapper.emitted('blur')).toEqual([['clear']])
    api.reset()
    expect(api.getValues()).toEqual(empty)
  } finally {
    vi.useRealTimers()
  }
})

it('keeps the open draft on debounced search and reports external replacement', async () => {
  vi.useFakeTimers()
  try {
    const { wrapper, api, modelValue } = setup()
    api.open()
    api.extendFilter([title])
    wrapper.getComponent(FilterTrigger).vm.$emit('update:search', 'text')
    vi.advanceTimersByTime(500)
    const submitted = { ...modelValue, search: 'text' }
    expect(wrapper.emitted('before-apply')).toEqual([[submitted, 'apply']])
    expect(wrapper.emitted('apply')).toEqual([[submitted, 0]])
    expect(wrapper.emitted('blur')).toBeUndefined()
    await wrapper.setProps({ modelValue: { ...modelValue } })
    expect(wrapper.emitted('blur')).toEqual([['external']])
    expect(api.getValues()).toEqual(modelValue)
  } finally {
    vi.useRealTimers()
  }
})

it('rejects malformed JSON atomically for both draft setters', () => {
  const { api, wrapper, modelValue } = setup()
  api.setPreset('p')
  const original = api.getValues()
  for (const input of [
    null, {}, { ...modelValue, applied: title }, { ...modelValue, search: 42 },
    { ...modelValue, visibleFields: {} }, { ...modelValue, summary: null },
    { ...modelValue, summary: { tokens: [null] } }, { ...modelValue, presetId: 'missing-group' },
    { ...modelValue, applied: { logic: 'or', conditions: [null] } },
    { ...modelValue, applied: { logic: 'and', conditions: [{ logic: 'or', conditions: {} }] } }
  ]) {
    expect(api.setValues(JSON.parse(JSON.stringify(input)))).toBe(false)
  }
  for (const input of [null, {}, [null], [title, query.applied]]) {
    expect(api.extendFilter(JSON.parse(JSON.stringify(input)))).toBe(false)
  }
  expect(api.getValues()).toEqual(original)
  expect(wrapper.emitted('apply')).toBeUndefined()
})

it('debounces field search against the applied snapshot without submitting a draft preset', async () => {
  vi.useFakeTimers()
  try {
    const { wrapper, api, modelValue } = setup()
    await wrapper.setProps({ searchField: title.field, searchOperator: '=' })
    api.open()
    api.setPreset('p')
    wrapper.getComponent(FilterTrigger).vm.$emit('update:search', title.value)
    vi.advanceTimersByTime(500)
    const [submitted] = wrapper.emitted<[FilterSnapshot, number]>('apply')![0]!
    expect(submitted.applied.conditions).toEqual([...modelValue.applied.conditions, title])
    expect(submitted.summary.tokens[0]?.kind).toBe('search')
    expect(submitted.search).toBeUndefined()
    await wrapper.setProps({ modelValue: submitted })
    expect(api.getValues().presetId).toBe('p')
    expect(wrapper.emitted('blur')).toBeUndefined()
    api.reset({ keepSearch: true })
    expect(api.getValues().applied.conditions).toEqual([title])
  } finally {
    vi.useRealTimers()
  }
})

it('cancels scheduled work on close even with the popover hidden, on loading and during input callbacks', async () => {
  vi.useFakeTimers()
  try {
    const { wrapper, api, modelValue } = setup()
    const trigger = wrapper.getComponent(FilterTrigger)
    trigger.vm.$emit('update:search', 'first')
    api.close()
    expect(api.getValues()).toEqual(modelValue)
    vi.advanceTimersByTime(500)
    trigger.vm.$emit('update:search', 'second')
    await wrapper.setProps({ loading: true })
    await wrapper.setProps({ loading: false })
    vi.advanceTimersByTime(500)
    await wrapper.setProps({ 'onSearch-input': (search: string) => api.setValues({ ...modelValue, search }) })
    trigger.vm.$emit('update:search', 'third')
    vi.advanceTimersByTime(500)
    expect(wrapper.emitted('apply')).toBeUndefined()
    expect(wrapper.emitted('blur')).toBeUndefined()
  } finally {
    vi.useRealTimers()
  }
})

it('derives tokens from JSON, rejects revoked fields and isolates panel instances', () => {
  const state = { applied: { logic: 'and', conditions: [title] }, visibleFields: query.select, search: 'independent' } as const
  const value = createFilterSnapshot(JSON.stringify(state), schema.fields)
  expect(value.summary.tokens).toEqual([{ id: 'field:crm.deal.title', field: title.field, label: 'Название: test', kind: 'condition' }])
  expect(() => createFilterSnapshot(value, schema.fields.filter(f => f.key !== title.field))).toThrow()
  const first = setup()
  const second = setup()
  first.api.open()
  expect(first.api.setValues(value)).toBe(true)
  first.api.apply()
  expect(first.wrapper.emitted('apply')).toEqual([[value, 0]])
  expect(second.api.getValues()).toEqual(second.modelValue)
  expect(second.wrapper.emitted('apply')).toBeUndefined()
})

it('prevents recursive submissions during manual, clear and debounced dispatch', async () => {
  vi.useFakeTimers()
  try {
    const { wrapper, api } = setup()
    await wrapper.setProps({
      'onBefore-apply': () => api.apply(),
      'onApply': () => api.reset(),
      'onClear': () => api.apply()
    })
    api.apply()
    api.reset()
    wrapper.getComponent(FilterTrigger).vm.$emit('update:search', 'text')
    vi.advanceTimersByTime(500)
    expect(wrapper.emitted('before-apply')?.map(args => args[1])).toEqual(['apply', 'clear', 'apply'])
    expect(wrapper.emitted('apply')).toHaveLength(3)
    expect(wrapper.emitted('clear')).toHaveLength(1)
    expect(api.getValues().search).toBe('text')
    wrapper.unmount()
  } finally {
    vi.useRealTimers()
  }
})
