import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { expect, it } from 'vitest'
import type { FilterFieldSlots, FilterPanelSlots, FilterSnapshot } from '../../src/runtime/types'
import FilterField from '../../src/runtime/components/FilterField.vue'
import FilterPanel from '../../src/runtime/components/FilterPanel.vue'
import { field } from '../fixtures/filter'

const popup = defineComponent({
  props: { open: Boolean },
  template: '<div><slot v-if="open" name="content" /></div>'
})

it('exposes typed field, preset, catalog and entity contexts with resolved slot functions', async () => {
  const owner = { ...field('owner', 'Ответственный', 'entity'), entityType: 'user' }
  const modelValue: FilterSnapshot = {
    visibleFields: [owner.key], applied: { logic: 'and', conditions: [] }, summary: { tokens: [] }
  }
  const picker = {
    entity: ({ b24ui, value, update }) => [
      h('button', {
        'class': b24ui.controls(),
        'data-picker': true,
        'onClick': () => update([{ entityType: 'user', id: 2, label: 'Тест' }])
      }, String(value.length))
    ]
  } satisfies FilterFieldSlots
  const slots = {
    presets: ({ b24ui }) => [h('span', { class: b24ui.presets() }, 'Шаблоны')],
    catalog: ({ b24ui, visibleFields }) => [h('span', { class: b24ui.catalog() }, visibleFields.join(','))],
    field: ({ field, condition, update, invalid }) => [
      h(FilterField, {
        'field': field,
        'modelValue': condition,
        'b24ui': { controls: 'qa-picker' },
        'onUpdate:modelValue': update,
        'onInvalid': invalid
      }, picker)
    ]
  } satisfies FilterPanelSlots
  const wrapper = mount(FilterPanel, {
    props: { fields: [owner], modelValue, defaults: modelValue, b24ui: { catalog: 'qa-catalog', presets: 'qa-presets' } },
    slots,
    global: { stubs: { Popover: popup, B24Popover: popup } }
  })
  try {
    wrapper.vm.open()
    await nextTick()
    expect(wrapper.get('.qa-presets > span').text()).toBe('Шаблоны')
    expect(wrapper.get('.qa-catalog > span').text()).toBe(owner.key)
    const control = wrapper.get('[data-slot="controls"].qa-picker [data-picker]')
    expect(control.classes()).toContain('flex')
    await control.trigger('click')
    wrapper.vm.apply()
    expect(wrapper.emitted('apply')?.[0]?.[0]).toMatchObject({
      applied: { conditions: [{ field: owner.key, operator: '=', value: { entityType: 'user', id: 2 } }] }
    })
  } finally {
    wrapper.unmount()
  }
})
