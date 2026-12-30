import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import EntitySelector from '../../src/runtime/components/EntitySelector.vue'
import { entityScope, toggleEntity } from '../../src/runtime/utils/entitySelection'
import type { EntityOption, EntityProvider, FieldSchema, OptionPage } from '../../src/runtime/types/filter'
import { field, scope } from '../fixtures/filter'

const user = { entityType: 'user', id: 0, label: 'U' }
const department = { entityType: 'department', id: 0, label: 'D' }
const staff = { ...field('responsible', 'Ответственный', 'entity'), multiple: true, operators: ['in'] as ['in'] }
const popup = defineComponent({
  props: { open: Boolean },
  emits: ['update:open'],
  template: '<div><button id="open" @click="$emit(\'update:open\',true)">Open</button><slot v-if="open" name="content" /></div>'
})
function create(provider: EntityProvider, initialField: FieldSchema = staff) {
  return mount(EntitySelector, {
    props: { provider, field: initialField, scope, modelValue: [user], debounce: 1, departments: true },
    global: { stubs: { B24Popover: popup, Popover: popup } }
  })
}

describe('EntitySelector', () => {
  it('isolates user, immutable scope, exists and ID capabilities', () => {
    expect(entityScope(staff, scope)).not.toBe(entityScope(staff, { ...scope, user: '2' }))
    expect(entityScope(staff, { ...scope, user: '' })).toBeUndefined()
    expect(entityScope({ ...staff, operators: ['exists'] }, scope)).toBeUndefined()
    expect(entityScope({ ...staff, permissions: { ...staff.permissions, filterable: false } }, scope)).toBeUndefined()
  })
  it('does not merge all-users with IDs or two modes of one department', () => {
    const recursive = { ...department, recursive: true }
    const all = { ...user, all: true }
    const list = toggleEntity([user, department], recursive, true)
    expect(list).toEqual([user, recursive])
    expect(toggleEntity(list, all, true)).toEqual([all])
    expect(toggleEntity([all], user, true)).toEqual([user])
    expect(toggleEntity([user], user, true)).toEqual([])
    expect(toggleEntity([user], { ...department, disabled: true }, true)).toEqual([user])
    expect(toggleEntity([user], { ...department, id: Number.MAX_SAFE_INTEGER + 1 }, true)).toEqual([user])
  })
  it('aborts on scope change and discards an uncancellable reply', async () => {
    let finish!: (page: OptionPage<EntityOption>) => void
    const listEntities = vi.fn<EntityProvider['listEntities']>(() => new Promise((resolve) => {
      finish = resolve
    }))
    const w = create({ listEntities })
    await w.get('#open').trigger('click')
    expect(listEntities.mock.calls[0]?.[1]).toMatchObject({ category: 'recent', scope })
    await w.setProps({ scope: { ...scope, user: 'other' }, modelValue: [] })
    expect(listEntities.mock.calls[0]?.[2].aborted).toBe(true)
    finish({ items: [department], more: false })
    await flushPromises()
    expect(w.text()).not.toContain('D')
  })
  it('403 clears the selection and disables lookup', async () => {
    const w = create({ listEntities: async () => {
      throw Object.assign(new Error('Denied'), { status: 403 })
    } })
    await w.get('#open').trigger('click')
    await flushPromises()
    expect(w.emitted('update:modelValue')).toEqual([[[]]])
    expect(w.text()).toContain('Нет доступа')
    expect(w.find('#open').exists()).toBe(false)
  })
  it('expands without selecting, pages once and cancels without emitting IDs', async () => {
    const listEntities = vi.fn<EntityProvider['listEntities']>(async (_, q) => ({
      items: q.parent ? [user] : [{ ...department, hasChildren: true }], more: !!q.parent && q.page === 1
    }))
    const w = create({ listEntities })
    await w.get('#open').trigger('click')
    await flushPromises()
    const click = async (label: string) => {
      await w.findAll('button').find(b => (b.find('[data-slot=label]').exists() ? b.get('[data-slot=label]').text() : b.text()) === label)!.trigger('click')
      await flushPromises()
    }
    await click('Отделы')
    await click('+')
    expect(listEntities.mock.calls.at(-1)?.[1].parent).toStrictEqual({ entityType: department.entityType, id: department.id })
    await click('Ещё')
    expect(listEntities.mock.calls.at(-1)?.[1].page).toBe(2)
    await click('✓ U')
    await click('Отмена')
    expect(w.emitted('update:modelValue')).toBeUndefined()
    expect(w.emitted('cancel')).toHaveLength(1)
  })
})

it('cancels the open draft when the operator changes selection mode', async () => {
  const w = create({ listEntities: async () => ({ items: [user], more: false }) })
  await w.get('#open').trigger('click')
  await flushPromises()
  await w.setProps({ multiple: false })
  expect(w.emitted('cancel')).toHaveLength(1)
  expect(w.emitted('update:modelValue')).toBeUndefined()
  expect(w.find('input').exists()).toBe(false)
})

it('requires an explicit single choice after a multiple selection', async () => {
  const second = { ...user, id: 2, label: 'Second' }
  const w = create({ listEntities: async () => ({ items: [user, second, department], more: false }) }, { ...staff, entityType: 'user' })
  await w.setProps({ modelValue: [user, second] })
  await w.setProps({ multiple: false })
  await w.get('#open').trigger('click')
  await flushPromises()
  const apply = () => w.get('[data-slot=actions] button')
  expect(apply().attributes('disabled')).toBeDefined()
  expect(w.findAll('[data-slot=row]')).toHaveLength(2)
  await apply().trigger('click')
  expect(w.emitted('update:modelValue')).toBeUndefined()
  await w.get('[data-slot=row] button').trigger('click')
  expect(apply().attributes('disabled')).toBeUndefined()
  await apply().trigger('click')
  expect(w.emitted('update:modelValue')).toEqual([[[user]]])
  w.unmount()
})

it('keeps company scope on search and never retries empty relations unscoped', async () => {
  const listEntities = vi.fn<EntityProvider['listEntities']>(async (_, q) => {
    if (q.scope.context !== 'company:2') throw new Error('Missing company scope')
    return { items: [], more: false }
  })
  const w = create({ listEntities })
  await w.setProps({ scope: { ...scope, context: 'company:2' }, field: { ...staff, key: 'crm.contact.id', entityType: 'contact' }, modelValue: [] })
  await w.get('#open').trigger('click')
  await flushPromises()
  await w.get('input').setValue('a')
  await w.get('input').setValue('ab')
  await new Promise(resolve => setTimeout(resolve, 25))
  expect(listEntities.mock.calls.map(([, q]) => [q.search, q.scope.context])).toEqual([['', 'company:2'], ['ab', 'company:2']])
  expect(w.text()).toContain('Нет совпадений')
  expect(w.text()).toContain('Попробуйте изменить условия поиска')
  w.unmount()
})
