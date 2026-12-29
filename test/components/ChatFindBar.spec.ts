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

  it('never previews hidden matches and updates when a disclosure opens', async () => {
    vi.stubGlobal('Highlight', undefined)
    const target = document.createElement('div')
    target.innerHTML = '<div style="display:none"><span>private note</span></div><details><summary>Public note</summary><p>hidden note</p>hidden text note</details>'
    document.body.append(target)
    const wrapper = await mountSuspended(ChatFindBar, { props: { target } })
    try {
      await wrapper.get('input').setValue('note')
      expect(wrapper.get('[role=status]').text()).toBe('1/1')
      expect(wrapper.get('[data-slot=preview]').text()).toBe('Public note')
      target.querySelector('details')!.setAttribute('open', '')
      await vi.waitFor(() => expect(wrapper.get('[role=status]').text()).toBe('1/3'))
      await wrapper.get('button').trigger('click')
      expect(wrapper.get('[data-slot=preview]').text()).toBe('hidden text note')
      target.querySelector('details')!.removeAttribute('open')
      await wrapper.get('input').trigger('keydown', { key: 'Enter', shiftKey: true })
      expect(wrapper.text()).not.toContain('hidden note')
      await vi.waitFor(() => expect(wrapper.get('[role=status]').text()).toBe('1/1'))
      expect(wrapper.get('[data-slot=preview]').text()).toBe('Public note')
    } finally {
      wrapper.unmount()
      target.remove()
      vi.unstubAllGlobals()
    }
  })

  it('never previews a parent after a streamed match disappears', async () => {
    vi.stubGlobal('Highlight', undefined)
    const outer = document.createElement('div')
    const target = document.createElement('section')
    outer.append(target)
    document.body.append(outer)
    target.innerHTML = '<p>Public note</p><span hidden>private annotation</span>'
    const wrapper = await mountSuspended(ChatFindBar, { props: { target } })
    try {
      const input = wrapper.get('input')
      await input.setValue('note')
      expect(wrapper.text()).toContain('Public note')
      target.querySelector('p')!.remove()
      await input.trigger('keydown', { key: 'Enter' })
      expect(wrapper.text()).not.toContain('private')
      target.innerHTML = '<p>Public note</p>'
      await vi.waitFor(() => expect(wrapper.text()).toContain('Public note'))
      outer.style.display = 'none'
      await vi.waitFor(() => expect(wrapper.text()).not.toContain('Public note'))
    } finally {
      wrapper.unmount()
      outer.remove()
      vi.unstubAllGlobals()
    }
  })

  it('preserves focus outside the toolbar when the parent closes search', async () => {
    const trigger = document.createElement('button')
    const other = document.createElement('button')
    document.body.append(trigger, other)
    const wrapper = await mountSuspended(ChatFindBar, {
      attachTo: document.body,
      props: { target: null, open: true, returnFocus: trigger }
    })
    try {
      other.focus()
      await wrapper.setProps({ open: false })
      expect(document.activeElement).toBe(other)
      await wrapper.setProps({ open: true })
      wrapper.get('input').element.focus()
      await wrapper.setProps({ open: false })
      expect(document.activeElement).toBe(trigger)
    } finally {
      wrapper.unmount()
      trigger.remove()
      other.remove()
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
