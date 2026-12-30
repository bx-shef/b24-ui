import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { addCollection } from '@iconify/vue'
import { icons as bx24 } from '@bxshefby/icons-json'
import { getIcons } from '@iconify/utils'
import PresetList from '../../src/runtime/components/PresetList.vue'
import type { FilterPreset, FilterSnapshot, PresetScope } from '../../src/runtime/types/filter'
import { query, scope } from '../fixtures/filter'

addCollection(getIcons(bx24, ['outline-plus-l', 'outline-settings', 'outline-pin', 'outline-check-l', 'outline-drag-l', 'outline-undo', 'outline-edit-l', 'outline-cross-m'])!)

const personal: PresetScope = { ...scope, kind: 'personal' }
const item: FilterPreset = {
  scope: personal, id: 'p', version: 1, name: 'QA', revision: 3,
  applied: query.applied, visibleFields: query.select, permissions: { edit: true, delete: true }
}
const draft: FilterSnapshot = { applied: query.applied, visibleFields: query.select, summary: { tokens: [] } }

it('only shows matching presets and emits an intent without saving on selection', async () => {
  const foreign = { ...item, id: 'other', name: 'other', scope: { ...personal, user: 'other' } }
  const wrapper = mount(PresetList, { props: { scope: personal, draft, items: [item, foreign] } })
  expect(wrapper.text()).not.toContain('other')
  await wrapper.get('[title="QA"]').trigger('click')
  expect(wrapper.emitted('select')).toEqual([[item]])
  expect(wrapper.emitted('save')).toBeUndefined()
  await wrapper.setProps({ loading: true })
  expect(wrapper.get('[title="QA"]').attributes('disabled')).toBeDefined()
})

it('cancels copy without a hidden name and retains the draft after a failed save', async () => {
  const wrapper = mount(PresetList, { props: { scope: personal, draft, items: [] } })
  const click = async (label: string) => wrapper.findAll('button').find(button => button.text() === label)!.trigger('click')
  await click('Сохранить фильтр')
  await wrapper.get('input').setValue('Discard')
  await click('Отменить')
  expect(wrapper.emitted('save')).toBeUndefined()
  await click('Сохранить фильтр')
  expect(wrapper.get('input').element.value).toBe('')
  await wrapper.get('input').setValue('QA')
  await click('Сохранить')
  expect(wrapper.emitted('save')?.[0]).toMatchObject([{ name: 'QA', applied: draft.applied, scope: personal }, 0])
  await wrapper.setProps({ loading: true })
  await wrapper.setProps({ loading: false, error: 'Conflict' })
  expect(wrapper.get('input').element.value).toBe('QA')
  expect(wrapper.get('[role="alert"]').text()).toContain('Conflict')
})

it('requests a trimmed rename with the original id, conditions and revision', async () => {
  const wrapper = mount(PresetList, { props: { scope: personal, draft, items: [item] } })
  await wrapper.get('[aria-label="Настроить фильтр"]').trigger('click')
  await wrapper.get('[aria-label="Переименовать QA"]').trigger('click')
  await wrapper.get('input').setValue('  Copy  ')
  await wrapper.get('input').trigger('keydown.enter')
  expect(wrapper.emitted('preset-save')).toEqual([[{ ...item, name: 'Copy' }, item.revision]])
  expect(wrapper.emitted('save')).toEqual(wrapper.emitted('preset-save'))
  expect(item.name).toBe('QA')
  wrapper.unmount()
})

it('requests deletion only after confirmation', async () => {
  const wrapper = mount(PresetList, { props: { scope: personal, draft, items: [item] } })
  await wrapper.get('[aria-label="Настроить фильтр"]').trigger('click')
  await wrapper.get('[aria-label="Удалить QA"]').trigger('click')
  expect(wrapper.emitted('preset-delete')).toBeUndefined()
  wrapper.getComponent({ name: 'Modal' }).vm.$emit('confirm')
  expect(wrapper.emitted('preset-delete')).toEqual([[item]])
  expect(wrapper.emitted('remove')).toEqual([[item]])
  wrapper.unmount()
})

it('discards a pending title when the active scope changes', async () => {
  const wrapper = mount(PresetList, { props: { scope: personal, draft, items: [item] } })
  await wrapper.findAll('button').find(b => b.text() === 'Сохранить фильтр')!.trigger('click')
  await wrapper.get('input').setValue('Previous')
  await wrapper.setProps({ scope: { ...personal, user: 'other' } })
  expect(wrapper.find('input').exists()).toBe(false)
  expect(wrapper.emitted('save')).toBeUndefined()
})

it('does not substitute the refreshed list revision for the selected snapshot', async () => {
  const wrapper = mount(PresetList, { props: {
    scope: personal, draft: { ...draft, presetId: item.id }, persistedPreset: item, items: [item]
  } })
  await wrapper.setProps({ items: [{ ...item, revision: 4 }] })
  expect(wrapper.get('[role="alert"]').text()).toContain('выберите')
  expect(wrapper.emitted('save')).toBeUndefined()
})

it.each([{ user: 'other' }, { kind: 'shared' as const }, { revision: '2' }])('blocks an unrelated persisted preset with the same id (%o)', async (change) => {
  const persistedPreset = { ...item, scope: { ...personal, ...change } }
  const wrapper = mount(PresetList, { props: {
    scope: personal, draft: { ...draft, presetId: item.id }, persistedPreset, items: [item]
  } })
  expect(wrapper.get('[role="alert"]').text()).toContain('выберите')
})

it('offers only copy and settings for a selection and saves a separate unwrapped copy', async () => {
  const wrapper = mount(PresetList, { props: {
    scope: personal, items: [item], persistedPreset: item,
    draft: { ...draft, presetId: item.id, applied: { logic: 'and', conditions: [item.applied] } }
  } })
  const actions = wrapper.get('[data-slot="preset-actions"]').findAll('button')
  expect(actions).toHaveLength(2)
  expect(actions[0]!.text()).toBe('Сохранить копию')
  expect(actions[1]!.attributes('aria-label')).toBe('Настроить фильтр')
  await actions[0]!.trigger('click')
  await wrapper.get('input').setValue('Копия')
  await wrapper.findAll('button').find(b => b.text() === 'Сохранить')!.trigger('click')
  expect(wrapper.emitted('save')?.[0]).toMatchObject([{ name: 'Копия', applied: item.applied, revision: 0 }, 0])
  expect(wrapper.emitted<[FilterPreset, number]>('save')![0]![0].id).not.toBe(item.id)
})

it('keeps one default indicator in the selected row and reveals management without saving', async () => {
  const preset = { ...item, pinned: true, isDefault: true }
  const wrapper = mount(PresetList, { props: {
    scope: personal, items: [preset], draft: { ...draft, presetId: item.id }, persistedPreset: preset
  } })
  const row = wrapper.get('[data-slot="row"]')
  expect(row.findAll('span[role="img"][aria-label]')).toHaveLength(1)
  expect(row.find('[aria-label="По умолчанию"]').exists()).toBe(true)
  expect(wrapper.text()).toContain('Сохранить копию')
  const settings = wrapper.get('[aria-label="Настроить фильтр"]')
  expect(wrapper.find('[aria-label="Открепить QA"]').exists()).toBe(false)
  await settings.trigger('click')
  expect(settings.attributes('aria-pressed')).toBe('true')
  expect(wrapper.find('[aria-label="Открепить QA"]').exists()).toBe(true)
  expect(wrapper.text()).toContain('Вернуть по умолчанию')
  await settings.trigger('click')
  expect(wrapper.emitted('save')).toBeUndefined()
  expect(wrapper.emitted('restore')).toBeUndefined()
})

it('exposes direct actions and keyboard movement with and without a host editor', async () => {
  for (const editPreset of [undefined, () => {}]) {
    const wrapper = mount(PresetList, { props: {
      scope: personal, draft, editPreset, items: [item, { ...item, id: 'next', name: 'Next' }]
    } })
    await wrapper.get('[aria-label="Настроить фильтр"]').trigger('click')
    const row = wrapper.get('[data-slot="row"]')
    expect(row.find('[aria-haspopup="menu"]').exists()).toBe(false)
    expect(row.find('[aria-label="Удалить QA"]').exists()).toBe(true)
    expect(row.find(editPreset ? '[aria-label="Изменить QA"]' : '[aria-label="Переименовать QA"]').exists()).toBe(true)
    await row.get('[aria-label="Закрепить QA"]').trigger('click')
    expect(row.find('[aria-label="По умолчанию · QA"]').exists()).toBe(false)
    const pinned = { ...item, pinned: true, isDefault: true }
    expect(wrapper.emitted('preset-save')).toEqual([[pinned, 3]])
    expect(wrapper.emitted('save')).toEqual(wrapper.emitted('preset-save'))
    await wrapper.setProps({ items: [pinned, { ...item, id: 'next', name: 'Next' }] })
    await row.get('[aria-label="Открепить QA"]').trigger('click')
    expect(wrapper.emitted('preset-save')?.[1]).toEqual([{ ...item, pinned: false, isDefault: false }, 3])
    await row.trigger('keydown', { key: 'ArrowDown', altKey: true })
    expect(wrapper.emitted('move')).toEqual([[pinned, 1]])
    wrapper.unmount()
  }
})

it('only warns about a conflicting saved version after loading a personal preset', async () => {
  const wrapper = mount(PresetList, { props: {
    scope: personal, draft: { ...draft, presetId: item.id }, items: [item]
  } })
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(wrapper.text()).toContain('Сохранить копию')
  await wrapper.setProps({ persistedPreset: JSON.parse(JSON.stringify(item)) })
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  const newer = { ...item, revision: item.revision + 1 }
  await wrapper.setProps({ items: [newer], loading: true })
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  await wrapper.setProps({ loading: false })
  expect(wrapper.get('[role="alert"]').text()).toContain('выберите фильтр заново')
  await wrapper.setProps({ persistedPreset: newer })
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(wrapper.emitted('save')).toBeUndefined()
})
