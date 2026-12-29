import { shallowMount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import FilterPanel from '../../src/runtime/components/FilterPanel.vue'
import FilterTrigger from '../../src/runtime/components/FilterTrigger.vue'
import { buildFilterSummary } from '../../src/runtime/composables/useFilterPanel'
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
