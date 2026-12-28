import { expect, it, vi } from 'vitest'
import { useFilterPanel } from '../../src/runtime/composables/useFilterPanel'
import type { FilterPreset, FilterSnapshot } from '../../src/runtime/types/filter'
import { query, schema, scope } from '../fixtures/filter'

function setup() {
  const modelValue: FilterSnapshot = { applied: query.applied, visibleFields: query.select, summary: { tokens: [{ id: 'a', kind: 'condition', label: '100', field: 'crm.deal.opportunity' }] } }
  const persistedPreset: FilterPreset = {
    version: 1, revision: 1, scope: { ...scope, kind: 'personal' }, name: 'A', id: 'p',
    permissions: { edit: true, delete: true }, visibleFields: query.select,
    applied: { logic: 'and', conditions: [...query.applied.conditions, { field: 'crm.deal.id', operator: '=', value: 0 }] }
  }
  const commit = vi.fn()
  const panel = useFilterPanel({ fields: schema.fields, modelValue, defaults: modelValue, persistedPreset }, commit)
  panel.open.value = true
  return { panel, commit, persistedPreset, modelValue }
}
it('cancels hidden ids, field order, errors and preset selection without writes', () => {
  const { panel, commit, persistedPreset, modelValue } = setup()
  panel.select(persistedPreset)
  panel.update('crm.deal.id', { field: 'crm.deal.id', operator: '=', value: { id: 12, entityType: 'contact' } })
  panel.errors.value.id = 'invalid'
  panel.setFields([])
  panel.apply()
  panel.cancel()
  expect(panel.draft.value).toEqual(modelValue)
  expect(panel.errors.value).toEqual({})
  expect(persistedPreset.applied.conditions).toHaveLength(2)
  expect(commit).not.toHaveBeenCalled()
})
it('separates layout, reset, default and clear', () => {
  const { panel, commit, modelValue } = setup()
  panel.move(0, 1)
  panel.resetValues()
  expect(panel.visibleFields.value).toEqual([...query.select].reverse())
  panel.restoreFields()
  expect(panel.visibleFields.value).toEqual(query.select)
  expect(panel.draft.value.applied.conditions).toEqual([])
  panel.replace(modelValue)
  expect(panel.draft.value).toEqual(modelValue)
  expect(commit).not.toHaveBeenCalled()
  panel.clear()
  expect(commit).toHaveBeenCalledExactlyOnceWith({ ...modelValue, applied: { logic: 'and', conditions: [] }, summary: { tokens: [] } })
})
it('applies one detached snapshot with a single preset token', () => {
  const { panel, commit, persistedPreset } = setup()
  panel.select(persistedPreset)
  expect(panel.draft.value.summary.tokens).toHaveLength(1)
  panel.apply()
  expect(commit).toHaveBeenCalledTimes(1)
  panel.resetValues()
  expect(commit.mock.calls[0]![0].applied.conditions).toEqual([persistedPreset.applied])
})
it('detaches only the preset group and retains added draft conditions until apply', () => {
  const { panel, commit, persistedPreset } = setup()
  panel.select(persistedPreset)
  const extra = { field: 'crm.deal.id', operator: '>', value: 5 } as const
  panel.update(extra.field, extra)
  expect(panel.draft.value.applied).toEqual({ logic: 'and', conditions: [persistedPreset.applied, extra] })
  panel.detachPreset()
  expect(panel.draft.value.presetId).toBeUndefined()
  expect(panel.draft.value.summary.tokens.map(t => t.kind)).toEqual(['condition'])
  expect(panel.draft.value.applied.conditions).toEqual([extra])
  expect(commit).not.toHaveBeenCalled()
  panel.apply()
  expect(commit.mock.calls[0]![0].applied.conditions).toEqual([extra])
})

it('rejects inaccessible expressions', () => {
  const { panel, commit } = setup()
  panel.update('demo.hidden', { field: 'demo.hidden', value: false, operator: '=' })
  panel.apply()
  expect(commit).not.toHaveBeenCalled()
})
it('uses explicit exact search only on submit when contains is unavailable', () => {
  const { modelValue, commit } = setup()
  const panel = useFilterPanel({ modelValue, defaults: modelValue, fields: schema.fields, searchField: 'crm.deal.title', searchOperator: '=' }, commit)
  panel.search.value = 'QA'
  expect(commit).not.toHaveBeenCalled()
  panel.apply()
  expect(commit.mock.calls[0]![0].applied.conditions.at(-1)).toEqual({ field: 'crm.deal.title', operator: '=', value: 'QA' })
})

it('keeps the draft editable when a save error blocks clear and remove', () => {
  const { modelValue, persistedPreset, commit } = setup()
  const props = { fields: schema.fields, modelValue, defaults: modelValue, persistedPreset, error: 'Save failed' }
  const panel = useFilterPanel(props, commit)
  panel.open.value = true
  panel.select(persistedPreset)
  panel.move(0, 1)
  panel.errors.value.id = 'invalid'
  const draft = panel.draft.value
  const generation = panel.generation.value

  panel.clear()
  panel.detachPreset()
  panel.apply()
  expect(panel.draft.value.presetId).toBe(persistedPreset.id)
  expect(panel.draft.value).toBe(draft)
  panel.update('crm.deal.id', { field: 'crm.deal.id', operator: '=', value: 42 })
  panel.remove(modelValue.summary.tokens[0]!)
  expect(panel.draft.value).toBe(draft)
  expect(panel.condition('crm.deal.id')?.value).toBe(42)
  expect(panel.errors.value.id).toBe('invalid')
  expect(panel.generation.value).toBe(generation)
  expect(panel.open.value).toBe(true)
  expect(commit).not.toHaveBeenCalled()

  props.error = ''
  panel.errors.value.id = undefined
  panel.apply()
  expect(commit).toHaveBeenCalledExactlyOnceWith(draft)
})
