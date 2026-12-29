import { createSSRApp, defineComponent, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import EntitySelector from '../../src/runtime/components/EntitySelector.vue'
import FilterPanel from '../../src/runtime/components/FilterPanel.vue'
import type { EntityOption, EntityProvider, FilterPreset, FilterSnapshot, OptionPage } from '../../src/runtime/types/filter'
import { field, scope } from '../fixtures/filter'

// Keep the real inputs and rows, replacing only portal placement and transitions.
const popup = defineComponent({
  props: { open: Boolean },
  emits: ['update:open'],
  template: `<div><button data-open @click="$emit('update:open', true)" /><slot v-if="open" name="content" /></div>`
})
const global = { stubs: { B24Popover: popup, Popover: popup } }
const title = 'Очень длинное название пользовательского поля '.repeat(8)

it.each([100, 500, 1000])('renders only the visible fields from %i and applies the last of 100 presets once', async (size) => {
  const fields = Array.from({ length: size }, (_, i) => field('UF_' + i, title + i, 'string'))
  const visibleFields = fields.slice(-3).map(item => item.key)
  const modelValue: FilterSnapshot = {
    visibleFields: [fields[0]!.key], applied: { logic: 'and', conditions: [] }, summary: { tokens: [] }
  }
  const presets = Array.from({ length: 100 }, (_, i): FilterPreset => ({
    version: 1, revision: 1, scope: { ...scope, kind: 'personal' }, name: title + i, id: 'p' + i,
    permissions: { edit: true, delete: true }, visibleFields,
    applied: { logic: 'and', conditions: visibleFields.map(key => ({ field: key, operator: '=', value: 'value-' + i })) }
  }))
  const wrapper = mount(FilterPanel, { props: { fields, presets, modelValue, defaults: modelValue }, global })
  try {
    for (let i = 0; i < 3; i++) {
      wrapper.vm.open()
      await nextTick()
      wrapper.vm.close()
      await nextTick()
    }
    wrapper.vm.open()
    expect(wrapper.vm.setPreset('p99')).toBe(true)
    await nextTick()
    const rows = wrapper.findAll('[data-field-key]')
    expect(rows.map(row => row.attributes('data-field-key'))).toEqual(visibleFields)
    expect(rows.at(-1)!.get('[title]').attributes('title')).toBe(title + (size - 1))
    expect(wrapper.emitted('apply')).toBeUndefined()
    expect(wrapper.emitted('preset-select')).toEqual([['p99']])
    wrapper.vm.apply()
    await nextTick()
    expect(wrapper.emitted('apply')).toEqual([[expect.objectContaining({
      presetId: 'p99', visibleFields, applied: { logic: 'and', conditions: [presets[99]!.applied] }
    }), 0]])
    expect(wrapper.emitted('show')).toHaveLength(4)
    expect(wrapper.emitted('cancel')).toHaveLength(3)
  } finally {
    wrapper.unmount()
  }
})

it('keeps 50 selected employees while coalescing input and ignoring late results', async () => {
  const employees = Array.from({ length: 50 }, (_, id) => ({ entityType: 'user', id, label: title + id }))
  const pending: Array<(result: OptionPage<EntityOption>) => void> = []
  const listEntities = vi.fn<EntityProvider['listEntities']>(() => new Promise((resolve) => {
    pending.push(resolve)
  }))
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const wrapper = mount(EntitySelector, {
    props: {
      provider: { listEntities }, scope, modelValue: employees, debounce: 250,
      field: { ...field('responsible', 'Ответственный', 'entity'), multiple: true, operators: ['in'] }
    },
    global
  })
  try {
    expect(wrapper.findAll('button[aria-label^="Удалить "]')).toHaveLength(50)
    expect(listEntities).not.toHaveBeenCalled()
    await wrapper.get('[data-open]').trigger('click')
    const input = wrapper.get('input')
    for (const value of ['И', 'Ив', 'Ива', 'Иван']) {
      await input.setValue(value)
      await vi.advanceTimersByTimeAsync(40)
    }
    expect(listEntities.mock.calls[0]![2].aborted).toBe(true)
    expect(listEntities).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(210)
    expect(listEntities.mock.calls.map(([, query]) => query.search)).toEqual(['', 'Иван'])
    pending[1]!({ items: [{ entityType: 'user', id: 51, label: 'Иван' }], more: false })
    await nextTick()
    pending[0]!({ items: [{ entityType: 'user', id: 52, label: 'Устаревший' }], more: false })
    await nextTick()
    await nextTick()
    const results = wrapper.get('[data-slot=results]')
    expect(results.text()).toContain('Иван')
    expect(results.text()).not.toContain('Устаревший')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await input.setValue('Пётр')
    await vi.advanceTimersByTimeAsync(250)
    expect(listEntities).toHaveBeenCalledTimes(3)
    expect(listEntities.mock.calls[2]![2].aborted).toBe(false)
  } finally {
    wrapper.unmount()
    vi.useRealTimers()
  }
  expect(listEntities.mock.calls[2]![2].aborted).toBe(true)
})

it('hydrates the collapsed summary without duplicating handlers and cancels pending search on disposal', async () => {
  const fields = Array.from({ length: 1000 }, (_, i) => field('UF_' + i, title + i, 'string'))
  const active = fields.slice(-50)
  const modelValue: FilterSnapshot = {
    visibleFields: active.map(item => item.key),
    applied: { logic: 'and', conditions: active.map(item => ({ field: item.key, operator: '=', value: item.title })) },
    summary: { tokens: active.map(item => ({ id: item.key, kind: 'condition', label: item.title, field: item.key })) }
  }
  const onApply = vi.fn()
  const onSearchInput = vi.fn()
  const render = () => h(FilterPanel, { fields, modelValue, defaults: modelValue, onApply, onSearchInput })
  const container = document.createElement('div')
  container.innerHTML = await renderToString(createSSRApp(render))
  const tokens = container.querySelectorAll('[data-token]')
  expect(tokens).toHaveLength(2)
  expect(container.querySelector('[data-overflow]')?.textContent).toContain('и ещё 48')
  const app = createSSRApp(render)
  const warn = vi.spyOn(console, 'warn')
  const error = vi.spyOn(console, 'error')
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  try {
    app.mount(container)
    await nextTick()
    expect(container.querySelector('[data-token]')).toBe(tokens[0])
    expect([...warn.mock.calls, ...error.mock.calls].flat().join(' ')).not.toMatch(/hydration|recursive updates/i)
    const input = container.querySelector('input')!
    for (const value of ['A', 'AB', 'ABC']) {
      input.value = value
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()
    }
    expect(onSearchInput.mock.calls).toEqual([['A'], ['AB'], ['ABC']])
    await vi.advanceTimersByTimeAsync(500)
    expect(onApply).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ search: 'ABC' }), 0)
    input.value = 'ABCD'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(onSearchInput).toHaveBeenCalledTimes(4)
  } finally {
    app.unmount()
    warn.mockRestore()
    error.mockRestore()
    try {
      await vi.advanceTimersByTimeAsync(500)
    } finally {
      vi.useRealTimers()
    }
  }
  expect(onApply).toHaveBeenCalledTimes(1)
})
