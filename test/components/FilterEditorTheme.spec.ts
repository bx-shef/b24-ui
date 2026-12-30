import { expect, it } from 'vitest'
import { h } from 'vue'
import { mount } from '@vue/test-utils'
import Theme from '../../src/runtime/components/Theme.vue'
import EntitySelector from '../../src/runtime/components/EntitySelector.vue'
import FilterField from '../../src/runtime/components/FilterField.vue'
import { field, scope } from '../fixtures/filter'

it('combines editor defaults, scoped slots and instance classes without leaking to siblings', () => {
  const name = field('title', 'Название', 'string')
  const employee = { ...field('owner', 'Сотрудник', 'entity'), multiple: true, operators: ['in'] as ['in'] }
  const wrapper = mount(Theme, {
    props: {
      props: { filterField: { disabled: true }, entitySelector: { class: 'staff-theme' } },
      b24ui: { filterField: { root: 'field-theme', label: 'label-theme' }, entitySelector: { root: 'staff-root' } }
    },
    slots: {
      default: () => [
        h(FilterField, { field: name, disabled: false, class: 'field-host', b24ui: { label: 'label-host' } }),
        h(FilterField, { field: name }),
        h(EntitySelector, { field: employee, scope, provider: { listEntities: async () => ({ items: [], more: false }) } })
      ]
    }
  })
  const [first, second] = wrapper.findAll('fieldset')
  expect(first!.classes()).toEqual(expect.arrayContaining(['field-theme', 'field-host']))
  expect(first!.attributes('disabled')).toBeUndefined()
  expect(first!.get('legend').classes()).toContain('label-host')
  expect(second!.attributes('disabled')).toBeDefined()
  expect(second!.get('legend').classes()).toContain('label-theme')
  expect(second!.classes()).not.toContain('field-host')
  expect(wrapper.get('.staff-root').classes()).toContain('staff-theme')
  wrapper.unmount()
})
