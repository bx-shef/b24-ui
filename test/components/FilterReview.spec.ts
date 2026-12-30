import { nextTick, reactive } from 'vue'
import { expect, it, vi } from 'vitest'
import { useFilterPanel } from '../../src/runtime/composables/useFilterPanel'
import type { FilterGroup, FilterPreset, FilterSnapshot } from '../../src/runtime/types/filter'
import { createFilterSnapshot } from '../../src/runtime/utils/filterSnapshot'
import { schema, scope, query } from '../fixtures/filter'

const lower = { field: 'crm.deal.opportunity', operator: '>=', value: '100' } as const
const upper = { field: lower.field, operator: '<', value: '500' } as const
const title = { field: 'crm.deal.title', operator: '=', value: 'Example' } as const
const range: FilterGroup = { logic: 'and', conditions: [lower, upper] }
const either: FilterGroup = { logic: 'or', conditions: [range, title] }
const preset: FilterPreset = {
  id: 'saved', name: 'Выборка', scope: { ...scope, kind: 'personal' }, version: 1, revision: 1,
  visibleFields: query.select, permissions: { edit: true, delete: true }, applied: either
}
function setup(applied: FilterGroup = range) {
  const modelValue = createFilterSnapshot({ applied, visibleFields: query.select }, schema.fields)
  const props = reactive({ modelValue, defaults: modelValue, fields: schema.fields, presets: [preset], searchable: true, preserveSearchOnDisable: false, inlinePreset: true })
  const commit = vi.fn<(snapshot: FilterSnapshot) => void>()
  const panel = useFilterPanel(props, commit)
  return { props, panel, commit }
}

it.each([0, 1])('removes only range bound %i and leaves the other chip and editable value', (index) => {
  const { panel, commit, props } = setup()
  const tokens = panel.summary.value.tokens
  expect(new Set(tokens.map(t => t.id)).size).toBe(2)
  panel.update(title.field, title)
  expect(panel.draftSummary.value.tokens).toHaveLength(3)
  panel.remove(tokens[index]!)
  const remaining = range.conditions[1 - index]!
  expect(commit.mock.calls[0]![0].applied.conditions).toEqual([remaining])
  expect(panel.condition(lower.field)).toEqual(remaining)
  expect(panel.getValues().summary.tokens[0]?.label).toContain(index ? '100' : '500')
  expect(props.modelValue.applied.conditions).toHaveLength(2)
})

it('rebuilds missing labels on setValues and extends both bounds without flattening the preset', () => {
  const { panel, commit } = setup()
  expect(panel.setValues({ ...panel.getValues(), applied: either, summary: { tokens: [] } })).toBe(true)
  expect(panel.getValues().summary.tokens.map(t => t.label)).toEqual(['ИЛИ (Сумма: >= 100 И Сумма: < 500)', 'ИЛИ Название: Example'])
  expect(panel.setPreset('saved')).toBe(true)
  expect(panel.extendFilter([lower, upper])).toBe(true)
  expect(panel.extendFilter([{ ...upper, value: '400' }])).toBe(true)
  expect(panel.draftSummary.value.tokens.map(t => t.kind)).toEqual(['preset', 'condition', 'condition'])
  expect(panel.getValues().applied.conditions).toEqual([either, lower, { ...upper, value: '400' }])
  expect(commit).not.toHaveBeenCalled()
  panel.apply()
  expect(commit.mock.calls[0]![0].applied.conditions[0]).toEqual(either)
})

it('removes whole groups by position without flattening the tree or applying stale actions', async () => {
  const { panel, commit, props } = setup({ logic: 'and', conditions: [either, range, lower, upper] })
  const tokens = panel.summary.value.tokens
  expect(tokens[0]?.label).toContain('ИЛИ')
  panel.remove(tokens.slice(1, 3))
  props.modelValue = commit.mock.calls[0]![0]
  await nextTick()
  expect(props.modelValue.applied.conditions).toEqual([either, upper])
  panel.remove(tokens[1]!)
  expect(commit).toHaveBeenCalledTimes(1)
  expect(panel.summary.value.tokens).toHaveLength(2)
})

it('preserves root OR until the last branch is removed', async () => {
  const { panel, commit, props } = setup(either)
  panel.remove(panel.summary.value.tokens[1]!)
  props.modelValue = commit.mock.calls[0]![0]
  await nextTick()
  expect(props.modelValue.applied).toEqual({ logic: 'or', conditions: [range] })
  panel.remove(panel.summary.value.tokens)
  expect(commit.mock.calls[1]![0].applied).toEqual({ logic: 'and', conditions: [] })
})

it('displays disabled free search as a removable chip and cancels pending text', async () => {
  vi.useFakeTimers()
  try {
    const { props, panel, commit } = setup()
    props.modelValue = { ...props.modelValue, search: 'old' }
    await nextTick()
    props.preserveSearchOnDisable = true
    panel.inputSearch('next')
    props.searchable = false
    await nextTick()
    vi.advanceTimersByTime(800)
    expect(commit).not.toHaveBeenCalled()
    expect(panel.search.value).toBe('old')
    const chip = panel.summary.value.tokens.at(-1)!
    expect(chip.label).toBe('Поиск: old')
    panel.remove(chip)
    expect(commit.mock.calls[0]![0].search).toBeUndefined()
    expect(commit.mock.calls[0]![0].applied).toEqual(range)
  } finally {
    vi.useRealTimers()
  }
})

it('edits the matching bound and keeps free text visible without a search box', () => {
  const { panel, props } = setup()
  props.preserveSearchOnDisable = true
  props.searchable = false
  props.modelValue = { ...props.modelValue, search: 'пример' }
  expect(panel.summary.value.tokens.map(t => t.kind)).toEqual(['condition', 'condition', 'search'])
  panel.update(lower.field, { ...upper, value: '400' })
  expect(panel.getValues().applied.conditions).toEqual([lower, { ...upper, value: '400' }])
  panel.update(lower.field)
  expect(panel.getValues().summary.tokens.map(t => t.label)).toEqual(['Сумма: < 400'])
})

it('keeps unrelated custom labels and removes a preset independently of nested restrictions', () => {
  const { panel, props, commit } = setup()
  const input = createFilterSnapshot({
    applied: { logic: 'and', conditions: [either, range, title] }, presetId: preset.id, visibleFields: query.select
  }, schema.fields, preset)
  input.summary.tokens[2] = { kind: 'condition', field: title.field, label: 'Клиент', id: 'custom' }
  props.modelValue = input
  expect(panel.summary.value.tokens.map(t => t.kind)).toEqual(['preset', 'condition', 'condition'])
  panel.remove(panel.summary.value.tokens[0]!)
  const [output] = commit.mock.calls[0]!
  expect(output.presetId).toBeUndefined()
  expect(output.applied.conditions).toEqual([range, title])
  expect(output.summary.tokens.map(t => t.label)).toEqual(['(Сумма: >= 100 И Сумма: < 500)', 'Клиент'])
})

it('keeps both inherited and extra bounds when editing another preset field inline', () => {
  const { panel } = setup()
  const original: FilterGroup = { logic: 'and', conditions: [lower, title] }
  panel.select({ ...preset, applied: original })
  panel.extendFilter([upper])
  const changed = { ...title, value: 'Next' }
  panel.update(title.field, changed)
  expect(panel.getValues().applied.conditions).toEqual([lower, upper, changed])
  expect(panel.draftSummary.value.tokens).toHaveLength(3)
  expect(original.conditions).toEqual([lower, title])
})

it('risk-024: drops restored free text without changing the source, field conditions or preset', () => {
  const modelValue = createFilterSnapshot({
    search: 'монтаж', presetId: preset.id, visibleFields: query.select,
    applied: { logic: 'and', conditions: [either, title] }
  }, schema.fields, preset)
  const commit = vi.fn()
  const panel = useFilterPanel({ fields: schema.fields, modelValue, defaults: modelValue, searchable: false, presets: [preset] }, commit)
  expect(panel.getValues().search).toBeUndefined()
  expect(commit).not.toHaveBeenCalled()
  panel.setValues(modelValue)
  panel.cancel()
  panel.apply()
  expect(commit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ presetId: preset.id, applied: modelValue.applied }))
  expect(commit.mock.calls[0]![0]).not.toHaveProperty('search')
  expect(modelValue.search).toBe('монтаж')
})

it('cancels pending free text on disable without submitting draft field edits', async () => {
  vi.useFakeTimers()
  try {
    const { props, panel, commit } = setup()
    props.modelValue = { ...props.modelValue, search: 'old' }
    await nextTick()
    panel.update(title.field, title)
    panel.inputSearch('next')
    props.searchable = false
    await nextTick()
    vi.advanceTimersByTime(900)
    expect(commit).not.toHaveBeenCalled()
    expect(panel.getValues().search).toBeUndefined()
    expect(panel.getValues().applied.conditions).toContainEqual(title)
    panel.apply()
    expect(commit.mock.calls[0]![0]).not.toHaveProperty('search')
  } finally {
    vi.useRealTimers()
  }
})
