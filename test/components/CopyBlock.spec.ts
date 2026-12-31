import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { h } from 'vue'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import CopyBlock from '../../src/runtime/components/CopyBlock.vue'
import ProsePre from '../../src/runtime/components/prose/Pre.vue'
import { registerBuiltInIcons } from '../utils/registerBuiltInIcons'

registerBuiltInIcons()

describe('CopyBlock', () => {
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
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

  it('keeps the same button and copies only the completed code as text', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const wrapper = await mountSuspended(CopyBlock, { props: { text: '<div>', filename: 'test.html', streaming: true } })
    const button = wrapper.get('button')
    expect(button.attributes('aria-disabled')).toBe('true')
    await button.trigger('click')
    expect(writeText).not.toHaveBeenCalled()
    const text = '<div>Hello</div>'
    await wrapper.setProps({ text, streaming: false })
    expect(wrapper.get('code').text()).toBe(text)
    expect(wrapper.find('code div').exists()).toBe(false)
    expect(wrapper.get('button').element).toBe(button.element)
    await button.trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith(text)
    expect(wrapper.emitted('copied')).toHaveLength(1)
    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  it('copies the source rather than rendered Prose markup and forwards failures', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('Clipboard denied'))
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const wrapper = await mountSuspended(CopyBlock, {
      props: { text: 'const a = 1' },
      slots: { default: ({ text }: { text: string }) => h(ProsePre, { code: text, copy: false }, () => '1 | ' + text) }
    })
    expect(wrapper.findAll('button')).toHaveLength(1)
    expect(wrapper.get('pre').text()).toBe('1 | const a = 1')
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith('const a = 1')
    expect(wrapper.emitted('error')).toEqual([['failed']])
  })

  it('cancels a pending fallback when streaming resumes and copies the final block once', async () => {
    let deny!: () => void
    const writeText = vi.fn(() => new Promise<void>((_, reject) => {
      deny = reject
    }))
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    exec.mockReturnValue(true)
    const wrapper = await mountSuspended(CopyBlock, { props: { text: 'First' } })
    const button = wrapper.get('button')
    await button.trigger('click')
    await wrapper.setProps({ streaming: true })
    deny()
    await flushPromises()
    await button.trigger('click')
    expect(writeText).toHaveBeenCalledOnce()
    expect(exec).not.toHaveBeenCalled()
    await wrapper.setProps({ streaming: false, text: 'Final' })
    await button.trigger('click')
    deny()
    await flushPromises()
    expect(writeText).toHaveBeenLastCalledWith('Final')
    expect(exec).toHaveBeenCalledExactlyOnceWith('copy')
    expect(wrapper.emitted('copied')).toHaveLength(1)
    expect(wrapper.emitted('error')).toBeUndefined()
  })
})
