import { describe, it, expect, vi, afterEach } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import CopyButton from '../../src/runtime/components/CopyButton.vue'
import { registerBuiltInIcons } from '../utils/registerBuiltInIcons'

registerBuiltInIcons()

describe('CopyButton', () => {
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  function clipboard(value: unknown) {
    Object.defineProperty(navigator, 'clipboard', { value, configurable: true })
  }
  afterEach(() => {
    if (original) Object.defineProperty(navigator, 'clipboard', original)
    else delete (navigator as { clipboard?: unknown }).clipboard
  })

  it('copies the exact string and speaks success without changing the action name', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    clipboard({ writeText })
    const text = '  первый\nвторой\n'
    const wrapper = await mountSuspended(CopyButton, { props: { text, iconOnly: true, label: 'Copy answer' } })
    const button = wrapper.get('button')
    expect(button.attributes('type')).toBe('button')
    await button.trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith(text)
    expect(wrapper.emitted('copied')).toHaveLength(1)
    expect(wrapper.get('[role=status]').text()).toBe('Copied')
    expect(button.attributes('aria-label')).toBe('Copy answer')
    expect(await axe(wrapper.element)).toHaveNoViolations()
    await wrapper.setProps({ text: 'Updated' })
    expect(wrapper.get('[role=status]').text()).toBe('')
    await button.trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenLastCalledWith('Updated')
  })

  it('ignores repeated activation during a write and stale feedback after text changes', async () => {
    let finish!: () => void
    const writeText = vi.fn(() => new Promise<void>((resolve) => {
      finish = resolve
    }))
    clipboard({ writeText })
    const wrapper = await mountSuspended(CopyButton, { props: { text: 'Partial' } })
    const button = wrapper.get('button')
    await button.trigger('click')
    await button.trigger('click')
    expect(writeText).toHaveBeenCalledTimes(1)
    await wrapper.setProps({ text: 'Complete' })
    finish()
    await flushPromises()
    expect(wrapper.emitted('copied')).toBeUndefined()
    expect(wrapper.get('[role=status]').text()).toBe('')
    expect(button.attributes('aria-disabled')).not.toBe('true')
  })

  it('reports denial and a missing API without false success', async () => {
    clipboard({ writeText: vi.fn().mockRejectedValue(new Error('private details')) })
    const wrapper = await mountSuspended(CopyButton, { props: { text: 'Hello' } })
    const button = wrapper.get('button')
    await button.trigger('click')
    await flushPromises()
    expect(wrapper.get('[role=status]').text()).toBe('Could not copy')
    clipboard(undefined)
    await button.trigger('click')
    await flushPromises()
    expect(wrapper.get('[role=status]').text()).toBe('Clipboard unavailable')
    expect(wrapper.emitted('error')).toEqual([['failed'], ['unavailable']])
    expect(wrapper.emitted('copied')).toBeUndefined()
  })
})
