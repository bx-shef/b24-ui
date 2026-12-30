import { mount } from '@vue/test-utils'
import { nextTick, reactive } from 'vue'
import { expect, it, vi } from 'vitest'
import FilterPanel from '../../src/runtime/components/FilterPanel.vue'
import { useFilterPanel } from '../../src/runtime/composables/useFilterPanel'
import type { EntityRef, FieldSchema, FilterGroup, FilterPreset, FilterSnapshot } from '../../src/runtime/types/filter'
import { createFilterSnapshot } from '../../src/runtime/utils/filterSnapshot'
import { field, scope } from '../fixtures/filter'

const user = (id: number) => ({ entityType: 'user', id })
const owner: FieldSchema = {
  ...field('owner', 'Ответственный', 'entity'), multiple: true, operators: ['=', '!=', 'in', 'notIn'],
  options: [{ value: user(1), label: 'Первый' }, { value: user(2), label: 'Второй' }]
}
function branch(value: EntityRef): FilterGroup {
  return { logic: 'and', conditions: [{ field: owner.key, operator: '=', value }] }
}
function snapshot(applied: FilterGroup, schema = owner) {
  return createFilterSnapshot({ applied, visibleFields: [schema.key] }, [schema])
}
function panelWith(modelValue: FilterSnapshot, schema = owner) {
  const props = reactive({ fields: [schema], modelValue, defaults: modelValue })
  const commit = vi.fn<(value: FilterSnapshot) => void>()
  const panel = useFilterPanel(props, commit)
  return { props, panel, commit }
}

it.each([0, 1])('distinguishes nested branches after JSON, reorder and removal of branch %i', async (index) => {
  const original = snapshot({ logic: 'or', conditions: [branch(user(1)), branch(user(2))] })
  expect(new Set(original.summary.tokens.map(t => t.label)).size).toBe(2)
  expect(JSON.stringify(original)).not.toMatch(/Первый|Второй/)
  const modelValue = createFilterSnapshot(JSON.stringify(original), [owner])
  const popup = { template: '<div><slot name="content" /></div>' }
  const wrapper = mount(FilterPanel, {
    props: { fields: [owner], modelValue, defaults: modelValue },
    global: { stubs: { B24Popover: popup, Popover: popup, B24Modal: popup, Modal: popup } }
  })
  try {
    const buttons = () => wrapper.findAll('button[aria-label^="Снять условие "]')
    const labels = ['ИЛИ (Ответственный: Первый)', 'ИЛИ (Ответственный: Второй)']
    expect(buttons().map(button => button.text())).toEqual(labels)
    const reversed = snapshot({ logic: 'or', conditions: [...modelValue.applied.conditions].reverse() })
    await wrapper.setProps({ modelValue: reversed })
    expect(buttons().map(button => button.attributes('aria-label'))).toEqual(labels.reverse().map(label => 'Снять условие ' + label))
    await buttons()[index]!.trigger('click')
    const [sent] = wrapper.emitted<[FilterSnapshot]>('apply')![0]!
    expect(sent.applied.conditions).toEqual([branch(user(index + 1))])
    expect(JSON.stringify(sent)).not.toMatch(/Первый|Второй/)
    await wrapper.setProps({ modelValue: sent })
    expect(buttons().map(button => button.text())).toEqual(['(Ответственный: ' + (index ? 'Второй' : 'Первый') + ')'])
  } finally {
    wrapper.unmount()
  }
})

it('resolves a multi-selection by type, ID and recursive mode and discards provider metadata', () => {
  const values = [user(1), { entityType: 'department', id: 1 }, { entityType: 'department', id: 1, recursive: true },
    { entityType: 'company', id: 1 }, { entityType: 'custom', id: 'x' }]
  const names = ['Первый', 'Отдел', 'Отдел', 'Компания', 'Заказ']
  const options = values.map((value, i) => ({ value, label: names[i]! }))
  const schema = { ...owner, options }
  const input = { field: owner.key, operator: 'in' as const, value: values.map(value => ({ ...value, label: 'Лишнее имя' })) }
  const original = snapshot({ logic: 'and', conditions: [input] }, schema)
  const { panel, commit } = panelWith(original, schema)
  const [token] = panel.summary.value.tokens
  for (const name of names) expect(token?.label).toContain(name)
  expect(token?.label).toContain('с подотделами')
  panel.update(owner.key, { ...input, operator: 'notIn' })
  expect(panel.draftSummary.value.tokens[0]?.label).toContain('Кроме')
  panel.apply()
  for (const value of [original, panel.getValues(), commit.mock.calls[0]![0]]) {
    expect(JSON.stringify(value)).not.toMatch(/Первый|Лишнее имя|Заказ/)
    expect(value.applied.conditions[0]).toMatchObject({ value: values })
  }
})

it('refreshes names, ignores stale labels and hides revoked identities', async () => {
  const modelValue = snapshot(branch(user(1)))
  modelValue.summary.tokens = [{ kind: 'condition', field: owner.key, label: 'Старое имя', id: 'old' }]
  const { panel, props } = panelWith(modelValue)
  const label = () => panel.summary.value.tokens[0]?.label
  expect(label()).toBe('Ответственный: Первый')
  props.fields = [{ ...owner, options: [{ value: user(1), label: 'Новое имя' }] }]
  expect(label()).toBe('Ответственный: Новое имя')
  props.fields = [{ ...owner, options: [] }]
  expect(label()).toBe('Ответственный: Сотрудник №1')
  props.fields = [{ ...owner, options: [{ value: user(1), label: 'Запрещено', disabled: true }] }]
  expect(label()).toBe('Ответственный: Недоступное значение')
  props.fields = [{ ...owner, capabilities: { ...owner.capabilities, displayable: false } }]
  expect(label()).toBe('Ответственный: Недоступное значение')
  props.fields = [{ ...owner, permissions: { ...owner.permissions, filterable: false } }]
  await nextTick()
  expect(label()).toBe('Ответственный: Недоступное значение')
  expect(panel.invalid.value).toBe(true)
  expect(JSON.stringify(panel.getValues())).not.toMatch(/имя|Первый|Запрещено/)
})

it('keeps one preset chip and resolves entities again after detaching a refined preset', () => {
  const preset: FilterPreset = {
    id: 'saved', name: 'Шаблон', scope: { ...scope, kind: 'personal' }, version: 1, revision: 1,
    visibleFields: [owner.key], permissions: { edit: true, delete: true }, applied: branch(user(1))
  }
  const value = createFilterSnapshot({
    visibleFields: preset.visibleFields, applied: { logic: 'and', conditions: [preset.applied, branch(user(2))] }, presetId: preset.id
  }, [owner], preset)
  const { panel } = panelWith(value)
  expect(panel.summary.value.tokens.map(t => t.label)).toEqual(['Шаблон', '(Ответственный: Второй)'])
  panel.detachPreset()
  expect(panel.draftSummary.value.tokens.map(t => t.label)).toEqual(['(Ответственный: Второй)'])
  expect(JSON.stringify(panel.getValues())).not.toContain('Второй')
})
