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

it('keeps two tokens including the preset and groups the remainder without mutating the summary', async () => {
  const tokens = Array.from({ length: 8 }, (_, i) => ({ id: String(i), label: 'Поле ' + i, kind: i ? 'condition' as const : 'preset' as const }))
  const wrapper = mount(FilterTrigger, { props: { open: false, summary: { tokens }, search: 'текст' } })
  expect(wrapper.get('[data-compact]').text()).toBe('8')
  expect(wrapper.get('input').attributes('placeholder')).toBe('Поиск')
  expect(wrapper.get('[data-full]').text()).toBe('Поле 0Поле 1и ещё 6')
  const [open, remove] = wrapper.findAll('[data-overflow] button')
  expect(open!.attributes('title')).toContain('Поле 7')
  await open!.trigger('click')
  expect(wrapper.emitted('update:open')).toEqual([[true]])
  await remove!.trigger('click')
  expect(wrapper.emitted('removeGroup')).toEqual([[tokens.slice(2)]])
  expect(wrapper.emitted('clear')).toBeUndefined()
  expect(tokens).toHaveLength(8)
  await wrapper.setProps({ summary: { tokens: tokens.slice(0, 3) } })
  expect(wrapper.get('[data-overflow]').text()).toBe('и ещё 1')
  await wrapper.setProps({ summary: { tokens: tokens.slice(0, 2) } })
  expect(wrapper.find('[data-overflow]').exists()).toBe(false)
  expect(wrapper.get('input').attributes('placeholder')).toBe('Фильтр и поиск')
})

it('opens search from the magnifier, submits text and respects disabled state', async () => {
  const wrapper = mount(FilterTrigger, { props: { open: false, summary: { tokens: [] }, search: '' } })
  const button = wrapper.get('[data-search-button]')
  await button.trigger('click')
  expect(wrapper.emitted('update:open')).toEqual([[true]])
  expect(wrapper.emitted('submit')).toBeUndefined()
  await wrapper.setProps({ search: '123' })
  await button.trigger('click')
  expect(wrapper.emitted('submit')).toHaveLength(1)
  await wrapper.setProps({ disabled: true })
  await button.trigger('click')
  expect(wrapper.emitted('submit')).toHaveLength(1)
})

it('does not resubmit on key repeat or the second click of a double click', async () => {
  const wrapper = mount(FilterTrigger, { props: { open: true, summary: { tokens: [] }, search: '123' } })
  await wrapper.get('input').trigger('keydown', { key: 'Enter' })
  await wrapper.get('input').trigger('keydown', { key: 'Enter', repeat: true })
  expect(wrapper.emitted('submit')).toHaveLength(1)
  const button = wrapper.get('[data-search-button]')
  await button.trigger('click', { detail: 1 })
  await button.trigger('click', { detail: 2 })
  expect(wrapper.emitted('submit')).toHaveLength(2)
  wrapper.unmount()
})

it('aligns the filter action at the end of a token row without adding a search input', async () => {
  const wrapper = mount(FilterTrigger, { props: {
    open: false, searchable: false, summary: { tokens: [{ id: 'one', kind: 'condition' as const, label: 'Счёт' }] }, search: ''
  } })
  expect(wrapper.find('input').exists()).toBe(false)
  expect(wrapper.get('[data-filter-only]').classes()).toContain('ms-auto')
  await wrapper.get('[data-filter-only]').trigger('click')
  expect(wrapper.emitted('update:open')).toEqual([[true]])
  expect(wrapper.emitted('submit')).toBeUndefined()
  await wrapper.get('[data-clear-button]').trigger('click')
  expect(wrapper.emitted('clear')).toHaveLength(1)
})

it('keeps dialog hints on search and expansion state on toggle buttons', async () => {
  const wrapper = mount(FilterTrigger, { props: { open: false, summary: { tokens: [] }, search: '' } })
  expect(wrapper.get('[data-compact] button').attributes('aria-expanded')).toBe('false')
  for (const open of [false, true]) {
    await wrapper.setProps({ open })
    const input = wrapper.get('input')
    expect(input.attributes('aria-haspopup')).toBe('dialog')
    expect(input.attributes('aria-expanded')).toBeUndefined()
    expect(input.attributes('aria-label')).toBe('Фильтр и поиск')
  }
  await wrapper.setProps({ searchable: false })
  expect(wrapper.get('[data-filter-only]').attributes('aria-expanded')).toBe('true')
  await wrapper.setProps({ open: false })
  expect(wrapper.get('[data-filter-only]').attributes('aria-expanded')).toBe('false')
  wrapper.unmount()
})
