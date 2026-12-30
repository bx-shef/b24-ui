import { expect, it } from 'vitest'
import { h } from 'vue'
import { mount } from '@vue/test-utils'
import Theme from '../../src/runtime/components/Theme.vue'
import FilterPanel from '../../src/runtime/components/FilterPanel.vue'
import FilterTrigger from '../../src/runtime/components/FilterTrigger.vue'
import { schema } from '../fixtures/filter'
import type { FilterSnapshot } from '../../src/runtime/types/filter'

const modelValue: FilterSnapshot = { applied: { logic: 'and', conditions: [] }, visibleFields: [], summary: { tokens: [] } }

it('opens a themed filter without a text input and respects explicit search props', async () => {
  const props = { fields: schema.fields, modelValue, defaults: modelValue }
  const host = mount(Theme, {
    props: {
      props: { filterPanel: { searchable: false }, filterTrigger: { label: 'Условия' } },
      b24ui: { filterPanel: { root: 'panel-theme' }, filterTrigger: { full: 'trigger-theme' } }
    },
    slots: { default: () => [h(FilterPanel, { ...props, class: 'local-panel' }), h(FilterPanel, { ...props, searchable: true })] }
  })
  const [first, second] = host.findAllComponents(FilterPanel)
  expect(host.find('.panel-theme.local-panel .trigger-theme').exists()).toBe(true)
  expect(first!.find('input').exists()).toBe(false)
  expect(second!.find('input').exists()).toBe(true)
  const button = first!.get('[data-filter-only]')
  expect(button.text()).toContain('Условия')
  await button.trigger('click')
  expect(first!.getComponent(FilterTrigger).props('open')).toBe(true)
  expect(first!.emitted('apply')).toBeUndefined()
  host.unmount()
})
