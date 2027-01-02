import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { omitObjectAttrs } from '../../../src/runtime/utils'
import Callout from '../../../src/runtime/components/prose/Callout.vue'
import Collapsible from '../../../src/runtime/components/prose/Collapsible.vue'
import P from '../../../src/runtime/components/prose/P.vue'
import Accordion from '../../../src/runtime/components/prose/Accordion.vue'
import Badge from '../../../src/runtime/components/prose/Badge.vue'

describe('Markdown fallthrough attributes', () => {
  it('preserves only structured classes, styles and merged listeners', () => {
    const keep = {
      class: ['one', { two: true }],
      style: { padding: '1px' },
      onClick: [vi.fn(), vi.fn()],
      hidden: false,
      title: 'Example',
      tabindex: 0
    }
    expect(omitObjectAttrs({
      ...keep,
      config: { key: 'value' },
      options: ['one'],
      empty: [],
      notAnEvent: [vi.fn()],
      onFocus: [vi.fn(), 'text']
    })).toEqual(keep)
  })

  it.each([P, Badge])('filters the rendered attributes on %s', async (component) => {
    const onClick = vi.fn()
    const wrapper = await mountSuspended(component, {
      attrs: {
        'data-label': 'kept',
        'data-list': ['one'],
        'data-config': { value: true },
        'style': { padding: '2px' },
        onClick
      },
      slots: { default: () => 'Text' }
    })
    expect(wrapper.attributes('data-label')).toBe('kept')
    expect(wrapper.attributes('data-list')).toBeUndefined()
    expect(wrapper.attributes('data-config')).toBeUndefined()
    expect(wrapper.attributes('style')).toContain('2px')
    await wrapper.trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('names the callout link after filtering structured labels', async () => {
    const wrapper = await mountSuspended(Callout, {
      props: { to: '/guide' },
      attrs: { 'aria-label': ['ignored'] },
      slots: { default: () => 'Guide' }
    })
    expect(wrapper.attributes('id')).toBeTruthy()
    expect(wrapper.get('a').attributes('aria-labelledby')).toBe(wrapper.attributes('id'))
    expect(wrapper.get('a').attributes('aria-label')).toBeUndefined()
  })

  it('allows docs to defer mounting a closed schema', async () => {
    const wrapper = await mountSuspended(Collapsible, {
      attrs: { 'unmount-on-hide': true },
      slots: { default: () => 'Schema content' }
    })
    expect(wrapper.text()).not.toContain('Schema content')
    await wrapper.get('button').trigger('click')
    expect(wrapper.text()).toContain('Schema content')
  })

  it('keeps multiple accordion values and emits a model update', async () => {
    const wrapper = await mountSuspended(Accordion, {
      props: { defaultValue: ['0', '1'] },
      slots: { default: () => [h('div', { label: 'First' }, 'One'), h('div', { label: 'Second' }, 'Two')] }
    })
    const buttons = wrapper.findAll('[data-slot="trigger"]')
    expect(buttons.map(button => button.attributes('aria-expanded'))).toEqual(['true', 'true'])
    await buttons[0]!.trigger('click')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['1']])
    await wrapper.setProps({ modelValue: ['0'] })
    expect(buttons.map(button => button.attributes('aria-expanded'))).toEqual(['true', 'false'])
  })
})
