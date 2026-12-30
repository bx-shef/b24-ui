import { expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import FilterTrigger from '../../src/runtime/components/FilterTrigger.vue'

it('counts applied tokens only and delegates changes to the host', async () => {
  const preset = { id: 'a', kind: 'preset' as const, label: 'Several conditions' }
  const wrapper = mount(FilterTrigger, { props: { open: false, summary: { tokens: [preset] }, search: 'draft' } })
  expect(wrapper.get('[data-compact]').text()).toBe('1')
  await wrapper.get('[data-compact] button').trigger('click')
  expect(wrapper.emitted('update:open')).toEqual([[true]])
  expect(wrapper.props('open')).toBe(false)
  await wrapper.setProps({ open: true })
  await wrapper.get('input').setValue('changed')
  await wrapper.get('input').trigger('keydown', { key: 'Enter' })
  expect(wrapper.emitted('submit')).toHaveLength(1)
  expect(wrapper.emitted('update:search')).toEqual([['changed']])
  await wrapper.get('[title]').trigger('click')
  expect(wrapper.emitted('remove')).toEqual([[preset]])
  await wrapper.get('[aria-label="Очистить фильтр"]').trigger('click')
  expect(wrapper.emitted('clear')).toHaveLength(1)
  await wrapper.setProps({ open: false, summary: { tokens: [] }, disabled: true })
  expect(wrapper.get('[data-compact]').text()).toBe('')
  expect(wrapper.get('input').attributes('disabled')).toBeDefined()
})
