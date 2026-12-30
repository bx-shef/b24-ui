import { describe, it, expect, vi, afterEach } from 'vitest'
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
  afterEach(() => {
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
})
