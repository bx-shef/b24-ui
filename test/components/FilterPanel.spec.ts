import { nextTick, reactive } from 'vue'
import { mount } from '@vue/test-utils'
import FilterPanel from '../../src/runtime/components/FilterPanel.vue'
import { expect, it, vi } from 'vitest'
import { useFilterPanel } from '../../src/runtime/composables/useFilterPanel'
import type { FilterPreset, FilterSnapshot } from '../../src/runtime/types/filter'
import { field, query, schema, scope } from '../fixtures/filter'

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
  const extra = { field: 'crm.deal.id', operator: '=', value: 5 } as const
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

it('rechecks hidden nested enum values against the current schema without dropping the preset', () => {
  const { modelValue, persistedPreset, commit } = setup()
  const stage = field('stage', 'Стадия', 'enum')
  stage.options = [{ label: 'В работе', value: 'NEW' }]
  const props = reactive({ fields: [...schema.fields, stage], modelValue, defaults: modelValue })
  const panel = useFilterPanel(props, commit)
  panel.select({
    ...persistedPreset,
    applied: { logic: 'or', conditions: [{ field: stage.key, operator: '=', value: 'NEW' }] }
  })
  expect(panel.invalid.value).toBe(false)
  props.fields.at(-1)!.options![0]!.disabled = true
  panel.apply()
  expect(panel.invalid.value).toBe(true)
  expect(panel.draft.value.presetId).toBe(persistedPreset.id)
  expect(commit).not.toHaveBeenCalled()
})

it('rejects a hidden invalid decimal even when a custom validator accepts everything', () => {
  const { modelValue, commit } = setup()
  const panel = useFilterPanel({ modelValue, defaults: modelValue, fields: schema.fields, validateCustomCondition: () => true }, commit)
  panel.setFields([])
  panel.update('crm.deal.opportunity', { field: 'crm.deal.opportunity', operator: '=', value: '1e5' })
  panel.apply()
  expect(panel.condition('crm.deal.opportunity')?.value).toBe('1e5')
  expect(commit).not.toHaveBeenCalled()
})

it('requires an explicit validator for a declared custom operation', () => {
  const { modelValue, commit } = setup()
  const custom = field('custom', 'Код', 'unknown')
  const props = { modelValue, defaults: modelValue, fields: [...schema.fields, custom] }
  const condition = { field: custom.key, operator: '=' as const, value: 'QA' }
  const blocked = useFilterPanel(props, commit)
  blocked.update(custom.key, condition)
  blocked.apply()
  expect(commit).not.toHaveBeenCalled()
  const panel = useFilterPanel({ ...props, validateCustomCondition: (f, c) => f.key === custom.key && c.value === 'QA' }, commit)
  panel.update(custom.key, condition)
  panel.apply()
  expect(commit).toHaveBeenCalledTimes(1)
})

it('keeps required fields and blocks presets with missing or forbidden field keys', () => {
  const { modelValue, persistedPreset, commit } = setup()
  const fields = schema.fields.map(f => ({ ...f, required: f.key === 'crm.deal.opportunity', disabled: f.key === 'crm.deal.UF_CRM_QA_FLAG' }))
  const panel = useFilterPanel({ modelValue, defaults: modelValue, fields }, commit)
  panel.setFields(['crm.deal.title'])
  expect(panel.visibleFields.value).toEqual(modelValue.visibleFields)
  panel.select({ ...persistedPreset, visibleFields: ['crm.deal.title'] })
  panel.apply()
  expect(panel.invalid.value).toBe(true)
  panel.select({ ...persistedPreset, visibleFields: [...query.select, 'crm.deal.UF_CRM_QA_FLAG'] })
  panel.apply()
  panel.clear()
  expect(panel.visibleFields.value).toEqual([...query.select, 'crm.deal.UF_CRM_QA_FLAG'])
  expect(panel.draft.value.presetId).toBe(persistedPreset.id)
  expect(commit).not.toHaveBeenCalled()
  panel.restoreFields()
  panel.apply()
  expect(commit).toHaveBeenCalledTimes(1)
})

it('keeps free text independent of field conditions, preset selection and reset', () => {
  const { panel, persistedPreset } = setup()
  panel.search.value = 'Компа'
  expect(panel.condition('crm.deal.title')).toBeUndefined()
  panel.update('crm.deal.title', { field: 'crm.deal.title', operator: '=', value: 'Компания А' })
  expect(panel.search.value).toBe('Компа')
  panel.search.value = ''
  expect(panel.condition('crm.deal.title')?.value).toBe('Компания А')
  panel.search.value = 'доставка'
  panel.select(persistedPreset)
  expect(panel.search.value).toBe('доставка')
  panel.resetValues()
  expect(panel.search.value).toBe('')
})

it('moves the grabbed row before release, opens a gap and restores on cancellation', async () => {
  const { modelValue } = setup()
  const popup = { template: '<div><slot name="content" /></div>' }
  const wrapper = mount(FilterPanel, {
    props: { modelValue, defaults: modelValue, fields: schema.fields },
    global: { stubs: { B24Popover: popup, Popover: popup, B24Modal: popup, Modal: popup } }
  })
  const rows = wrapper.findAll<HTMLElement>('[data-field-key]')
  const first = rows[0]!
  const second = rows[1]!
  const parent = first.element.parentElement!
  parent.getBoundingClientRect = () => new DOMRect(0, 0, 500, 400)
  for (const [index, row] of rows.entries()) {
    Object.defineProperties(row.element, { offsetTop: { value: index * 74 }, offsetHeight: { value: 74 } })
  }
  const handle = first.get('button')
  Object.assign(handle.element, { setPointerCapture: vi.fn(), hasPointerCapture: () => false })
  const pointer = { pointerId: 3, button: 0, isPrimary: true }
  try {
    await handle.trigger('pointerdown', { ...pointer, clientY: 40 })
    await handle.trigger('pointermove', { ...pointer, clientY: 98 })
    await new Promise(resolve => requestAnimationFrame(resolve))
    await nextTick()
    expect(first.element.style.transform).toBe('translateY(58px)')
    expect(second.element.style.transform).toBe('translateY(-74px)')
    await handle.trigger('pointercancel', pointer)
    expect(first.element.style.transform).toBe('')
    expect(wrapper.findAll('[data-field-key]').map(row => row.attributes('data-field-key'))).toEqual(query.select)
  } finally {
    wrapper.unmount()
  }
})

it('shows simple preset fields and replaces a value without retaining a conflicting condition', () => {
  const { modelValue, persistedPreset, commit } = setup()
  const panel = useFilterPanel({ inlinePreset: true, fields: schema.fields, modelValue, defaults: modelValue }, commit)
  panel.select(persistedPreset)
  expect(panel.condition('crm.deal.id')?.value).toBe(0)
  panel.update('crm.deal.id', { field: 'crm.deal.id', operator: '=', value: 42 })
  expect(panel.draft.value.presetId).toBeUndefined()
  expect(panel.draft.value.applied.conditions).toEqual([...query.applied.conditions, { field: 'crm.deal.id', operator: '=', value: 42 }])
  expect(persistedPreset.applied.conditions[1]).toMatchObject({ value: 0 })
})
it('drops transient editor errors when a field is hidden', () => {
  const { panel } = setup()
  panel.errors.value['crm.deal.opportunity'] = 'Ошибка'
  expect(panel.invalid.value).toBe(true)
  panel.setFields(['crm.deal.title'])
  expect(panel.invalid.value).toBe(false)
})

it('removes grouped conditions in a single commit while preserving the preset, first condition and search', () => {
  const { modelValue, persistedPreset, panel, commit } = setup()
  panel.select(persistedPreset)
  panel.update('crm.deal.title', { field: 'crm.deal.title', operator: '=', value: 'QA' })
  panel.update('crm.deal.UF_CRM_QA_FLAG', { field: 'crm.deal.UF_CRM_QA_FLAG', operator: '=', value: false })
  panel.search.value = 'текст'
  panel.update('crm.deal.id', { field: 'crm.deal.id', operator: '=', value: 42 })
  Object.assign(modelValue, panel.draft.value)
  const tokens = modelValue.summary.tokens
  expect(tokens).toHaveLength(4)
  panel.remove(tokens.slice(2))
  expect(commit).toHaveBeenCalledTimes(1)
  expect(commit.mock.calls[0]![0]).toMatchObject({
    search: 'текст', presetId: persistedPreset.id, summary: { tokens: tokens.slice(0, 2) },
    applied: { conditions: modelValue.applied.conditions.slice(0, 2) }
  })
})

it('debounces typing separately from draft fields and cancels the timer on submit and cancel', () => {
  vi.useFakeTimers()
  try {
    const { panel, commit, modelValue } = setup()
    panel.update('crm.deal.id', { field: 'crm.deal.id', operator: '=', value: 42 })
    panel.inputSearch('1')
    vi.advanceTimersByTime(400)
    panel.inputSearch('123')
    vi.advanceTimersByTime(499)
    expect(commit).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(commit).toHaveBeenCalledWith({ ...modelValue, search: '123' })
    expect(panel.open.value).toBe(true)
    expect(panel.condition('crm.deal.id')?.value).toBe(42)
    panel.inputSearch('456')
    panel.apply()
    vi.advanceTimersByTime(600)
    expect(commit).toHaveBeenCalledTimes(2)
    panel.inputSearch('789')
    panel.cancel()
    vi.advanceTimersByTime(600)
    expect(commit).toHaveBeenCalledTimes(2)
  } finally {
    vi.useRealTimers()
  }
})

it.each([1200, false] as const)('respects search delay %s when clearing text', (searchDelay) => {
  vi.useFakeTimers()
  try {
    const { modelValue, commit } = setup()
    const panel = useFilterPanel({ fields: schema.fields, modelValue: { ...modelValue, search: '123' }, defaults: modelValue, searchDelay }, commit)
    panel.open.value = true
    panel.inputSearch('')
    vi.advanceTimersByTime(1199)
    expect(commit).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    if (searchDelay === false) {
      expect(commit).not.toHaveBeenCalled()
      panel.apply()
    }
    expect(commit).toHaveBeenCalledWith(modelValue)
    expect(panel.open.value).toBe(false)
  } finally {
    vi.useRealTimers()
  }
})

it.each([
  [undefined, 'Название: Без названия'],
  ['Сделка;', 'Сделка; Без названия'],
  ['', 'Без названия']
] as const)('customizes only the search chip prefix %s', (chipPrefix, expected) => {
  const { modelValue, commit } = setup()
  const title = { ...field('title', 'Название', 'string'), chipPrefix }
  const panel = useFilterPanel({ fields: [title], modelValue, defaults: modelValue }, commit)
  const condition = { field: title.key, operator: '=' as const, value: 'Без названия' }
  panel.update(title.key, condition)
  expect(panel.draft.value.summary.tokens.at(-1)?.label).toBe(expected)
  expect(panel.condition(title.key)).toEqual(condition)
  expect(title.title).toBe('Название')
})

it('keeps field changes on close without applying draft conditions or changing the model', () => {
  const { modelValue, commit } = setup()
  const layout = vi.fn()
  const panel = useFilterPanel({ modelValue, fields: schema.fields, defaults: modelValue }, commit, layout)
  panel.open.value = true
  panel.update('crm.deal.id', { field: 'crm.deal.id', operator: '=', value: 42 })
  panel.setFields(['crm.deal.id', ...query.select])
  panel.move(0, 2)
  panel.cancel()
  expect(panel.visibleFields.value).toEqual([...query.select, 'crm.deal.id'])
  expect(panel.condition('crm.deal.id')).toBeUndefined()
  panel.setFields(['crm.deal.title'])
  panel.cancel()
  expect(panel.visibleFields.value).toEqual(['crm.deal.title'])
  expect(panel.condition('crm.deal.opportunity')).toBeDefined()
  panel.setFields([])
  panel.cancel()
  expect(panel.visibleFields.value).toEqual([])
  panel.restoreFields()
  panel.cancel()
  expect(panel.visibleFields.value).toEqual(query.select)
  expect(layout).toHaveBeenCalledTimes(5)
  expect(commit).not.toHaveBeenCalled()
  expect(modelValue.visibleFields).toEqual(query.select)
})
