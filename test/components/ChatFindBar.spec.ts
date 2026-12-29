import { describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { axe } from 'vitest-axe'
import ChatFindBar from '../../src/runtime/components/ChatFindBar.vue'
import { registerBuiltInIcons } from '../utils/registerBuiltInIcons'

registerBuiltInIcons()

describe('ChatFindBar', () => {
  it('finds literal text, excludes controls and ignored messages, navigates in both directions and closes', async () => {
    const target = document.createElement('section')
    target.innerHTML = '<p>İ [a] and [A]</p><button>[a]</button><span data-find-ignore>[a]</span>'
    const original = target.innerHTML
    const wrapper = await mountSuspended(ChatFindBar, { props: { target } })
    const input = wrapper.get('input')
    await input.setValue('[a]')
    expect(wrapper.get('[role=status]').text()).toBe('1/2')
    await input.trigger('keydown', { key: 'Enter', shiftKey: true })
    expect(wrapper.get('[role=status]').text()).toBe('2/2')
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.get('[role=status]').text()).toBe('1/2')
    expect(target.innerHTML).toBe(original)
    expect(await axe(wrapper.element)).toHaveNoViolations()
    await input.trigger('keydown', { key: 'Escape' })
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    expect(wrapper.find('input').exists()).toBe(false)
    wrapper.unmount()
  })

  it('updates when the stream replaces text and works without custom highlights', async () => {
    vi.stubGlobal('Highlight', undefined)
    const target = document.createElement('div')
    target.textContent = 'Only one'
    try {
      const wrapper = await mountSuspended(ChatFindBar, { props: { target } })
      await wrapper.get('input').setValue('one')
      expect(wrapper.get('[data-slot=preview]').text()).toBe('Only one')
      target.textContent = 'one and one'
      await vi.waitFor(() => expect(wrapper.get('[role=status]').text()).toBe('1/2'))
      await wrapper.setProps({ target: null })
      expect(wrapper.get('[role=status]').text()).toBe('No matches')
      expect(wrapper.get('button').attributes('disabled')).toBeDefined()
      wrapper.unmount()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('bounds the result count on long transcripts', async () => {
    const target = document.createElement('div')
    target.textContent = 'x'.repeat(1001)
    const wrapper = await mountSuspended(ChatFindBar, { props: { target } })
    await wrapper.get('input').setValue('x')
    expect(wrapper.get('[role=status]').text()).toBe('1/1000+')
    await wrapper.get('button').trigger('click')
    expect(wrapper.get('[role=status]').text()).toBe('1000/1000+')
    wrapper.unmount()
  })
})
