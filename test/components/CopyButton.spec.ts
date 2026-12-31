import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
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
  const command = Object.getOwnPropertyDescriptor(document, 'execCommand')
  const exec = vi.fn<() => boolean>()
  beforeEach(() => {
    exec.mockReset().mockReturnValue(false)
    Object.defineProperty(document, 'execCommand', { configurable: true, value: exec })
  })
  afterEach(() => {
    if (command) Object.defineProperty(document, 'execCommand', command)
    else Reflect.deleteProperty(document, 'execCommand')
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
    expect(exec).not.toHaveBeenCalled()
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
    Object.defineProperty(document, 'execCommand', { value: undefined, configurable: true })
    await button.trigger('click')
    await flushPromises()
    expect(wrapper.get('[role=status]').text()).toBe('Clipboard unavailable')
    expect(wrapper.emitted('error')).toEqual([['failed'], ['unavailable']])
    expect(wrapper.emitted('copied')).toBeUndefined()
  })

  it.each(['missing', 'denied'])('copies the exact selection once when Clipboard API is %s', async (mode) => {
    clipboard(mode === 'missing' ? undefined : { writeText: vi.fn().mockRejectedValue(new Error('Denied')) })
    const text = '  один\nдва  \n'
    const wrapper = await mountSuspended(CopyButton, { props: { text, iconOnly: true } })
    const button = wrapper.get('button')
    button.element.focus()
    let selected: string | undefined
    exec.mockImplementation(() => {
      const area = document.activeElement as HTMLTextAreaElement
      selected = area.value.slice(area.selectionStart, area.selectionEnd)
      return true
    })
    await button.trigger('click')
    await flushPromises()
    expect(exec).toHaveBeenCalledExactlyOnceWith('copy')
    expect(selected).toBe(text)
    expect(document.activeElement).toBe(button.element)
    expect(document.querySelector('textarea')).toBeNull()
    expect(wrapper.emitted('copied')).toHaveLength(1)
    expect(wrapper.emitted('error')).toBeUndefined()
    expect(wrapper.get('[role=status]').text()).toBe('Copied')
  })

  it('does not write if focusing the temporary field unmounts the button', async () => {
    clipboard(undefined)
    exec.mockReturnValue(true)
    const wrapper = await mountSuspended(CopyButton, { props: { text: 'Stale' } })
    const onFocus = (event: FocusEvent) => {
      if (event.target instanceof HTMLTextAreaElement) wrapper.unmount()
    }
    document.addEventListener('focusin', onFocus)
    try {
      await wrapper.get('button').trigger('click')
      await flushPromises()
      expect(wrapper.exists()).toBe(false)
      expect(exec).not.toHaveBeenCalled()
      expect(document.querySelector('textarea')).toBeNull()
      expect(wrapper.emitted('copied')).toBeUndefined()
      expect(wrapper.emitted('error')).toBeUndefined()
    } finally {
      document.removeEventListener('focusin', onFocus)
    }
  })

  it('keeps temporary focus inside a dialog that traps focus', async () => {
    clipboard(undefined)
    exec.mockReturnValue(true)
    const wrapper = await mountSuspended(CopyButton, { props: { text: 'Dialog' } })
    const button = wrapper.get('button')
    const dialog = document.createElement('dialog')
    document.body.append(dialog)
    dialog.append(wrapper.element)
    dialog.showModal()
    button.element.focus()
    const trap = (event: FocusEvent) => {
      if (!dialog.contains(event.target as Node)) button.element.focus()
    }
    document.addEventListener('focusin', trap)
    try {
      await button.trigger('click')
      await flushPromises()
      expect(exec).toHaveBeenCalledExactlyOnceWith('copy')
      expect(document.activeElement).toBe(button.element)
      expect(document.querySelector('textarea')).toBeNull()
      expect(wrapper.emitted('copied')).toHaveLength(1)
    } finally {
      document.removeEventListener('focusin', trap)
      dialog.close()
      dialog.remove()
    }
  })

  it('keeps a successful copy when restoring focus changes the input type', async () => {
    clipboard(undefined)
    exec.mockReturnValue(true)
    const wrapper = await mountSuspended(CopyButton, { props: { text: 'Copy' } })
    const input = document.createElement('input')
    document.body.append(input)
    try {
      input.value = '1234'
      input.focus()
      input.setSelectionRange(1, 3)
      input.addEventListener('focus', () => {
        input.type = 'number'
      }, { once: true })
      await wrapper.get('button').trigger('click')
      await flushPromises()
      expect(input.type).toBe('number')
      expect(exec).toHaveBeenCalledExactlyOnceWith('copy')
      expect(document.querySelector('textarea')).toBeNull()
      expect(wrapper.emitted('copied')).toHaveLength(1)
      expect(wrapper.emitted('error')).toBeUndefined()
      expect(wrapper.get('[role=status]').text()).toBe('Copied')
    } finally {
      input.remove()
    }
  })

  it('restores a field selection and removes the temporary node when copy throws', async () => {
    clipboard(undefined)
    exec.mockImplementation(() => {
      throw new Error('Denied')
    })
    const wrapper = await mountSuspended(CopyButton, { props: { text: 'Copy' } })
    const input = document.createElement('input')
    document.body.append(input)
    try {
      input.value = 'abcdef'
      input.focus()
      input.setSelectionRange(1, 4, 'backward')
      await wrapper.get('button').trigger('click')
      await flushPromises()
      expect(exec).toHaveBeenCalledOnce()
      expect(document.activeElement).toBe(input)
      expect([input.selectionStart, input.selectionEnd, input.selectionDirection]).toEqual([1, 4, 'backward'])
      expect(document.querySelector('textarea')).toBeNull()
      expect(wrapper.emitted('error')).toEqual([['unavailable']])
      expect(wrapper.emitted('copied')).toBeUndefined()
    } finally {
      input.remove()
    }
  })

  it('restores a backward document selection on a false result', async () => {
    clipboard(undefined)
    const wrapper = await mountSuspended(CopyButton, { props: { text: 'Copy' } })
    const source = document.createTextNode('original')
    document.body.append(source)
    const selection = document.getSelection()!
    try {
      selection.setBaseAndExtent(source, 7, source, 1)
      exec.mockImplementation(() => {
        selection.removeAllRanges()
        return false
      })
      await wrapper.get('button').trigger('click')
      await flushPromises()
      expect(selection.toString()).toBe('rigina')
      expect([selection.anchorOffset, selection.focusOffset]).toEqual([7, 1])
      expect(document.querySelector('textarea')).toBeNull()
      expect(wrapper.emitted('copied')).toBeUndefined()
      expect(wrapper.emitted('error')).toEqual([['unavailable']])
    } finally {
      selection.removeAllRanges()
      source.remove()
    }
  })

  it.each(['text', 'disabled', 'unmount'])('skips delayed fallback after %s', async (change) => {
    let deny!: () => void
    clipboard({ writeText: () => new Promise<void>((_, reject) => {
      deny = reject
    }) })
    const wrapper = await mountSuspended(CopyButton, { props: { text: 'Old' } })
    await wrapper.get('button').trigger('click')
    deny()
    if (change === 'unmount') wrapper.unmount()
    else await wrapper.setProps(change === 'text' ? { text: 'New' } : { disabled: true })
    await flushPromises()
    expect(exec).not.toHaveBeenCalled()
    expect(wrapper.emitted('copied')).toBeUndefined()
    expect(wrapper.emitted('error')).toBeUndefined()
  })
})
