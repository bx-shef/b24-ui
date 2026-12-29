import { describe, it, expect, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { axe } from 'vitest-axe'
import { nextTick } from 'vue'
import ChatAsk from '../../src/runtime/components/ChatAsk.vue'
import { registerBuiltInIcons } from '../utils/registerBuiltInIcons'

registerBuiltInIcons()

const props = { requestId: 'one', questions: [{ question: 'Which month?', options: [{ label: 'May' }, { label: 'June' }] }] }

describe('ChatAsk', () => {
  it('submits once even if skip follows the same tick, and resets for a new request', async () => {
    const wrapper = await mountSuspended(ChatAsk, { props })
    expect(await axe(wrapper.element)).toHaveNoViolations()
    await wrapper.get('[role=radio]').trigger('click')
    const [send, skip] = wrapper.findAll('[data-slot=actions] button')
    await Promise.all([send!.trigger('click'), skip!.trigger('click')])
    expect(wrapper.emitted('submit')).toEqual([[{ answers: [{ selected: ['May'] }] }]])
    await wrapper.setProps({ requestId: 'two' })
    expect(wrapper.get('[data-slot=actions] button').attributes('disabled')).toBeDefined()
    await wrapper.findAll('[data-slot=actions] button')[1]!.trigger('click')
    expect(wrapper.emitted('submit')?.[1]).toEqual([{ decision: 'no', answers: [] }])
  })

  it('requires every question, trims custom text and keeps multiple labels in option order', async () => {
    const wrapper = await mountSuspended(ChatAsk, {
      props: { ...props, questions: [{ ...props.questions[0]!, multiSelect: true }, { question: 'Why?' }] }
    })
    const items = wrapper.findAll('[role=checkbox]')
    await items[1]!.trigger('click')
    await items[0]!.trigger('click')
    await items[2]!.trigger('click')
    const inputs = wrapper.findAll('input:not([type=hidden]):not([type=checkbox])')
    await inputs[0]!.setValue(' April ')
    await inputs[1]!.setValue('   ')
    expect(wrapper.get('[data-slot=actions] button').attributes('disabled')).toBeDefined()
    await inputs[1]!.setValue(' Report ')
    const composing = new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, cancelable: true })
    inputs[1]!.element.dispatchEvent(composing)
    expect(composing.defaultPrevented).toBe(false)
    expect(wrapper.emitted('submit')).toBeUndefined()
    await inputs[1]!.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('submit')).toEqual([[{ answers: [{ selected: ['May', 'June'], custom: 'April' }, { selected: [], custom: 'Report' }] }]])
  })

  it('does not submit Enter immediately after compositionend', async () => {
    const wrapper = await mountSuspended(ChatAsk, { props: { ...props, questions: [{ question: 'Name?' }] } })
    const input = wrapper.get('input')
    await input.setValue('東京')
    await input.trigger('compositionend')
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('restores output before considering expiry and never resubmits', async () => {
    const wrapper = await mountSuspended(ChatAsk, {
      props: { ...props, expiresAt: 1, output: { answers: [{ selected: ['June'] }] } }
    })
    expect(wrapper.text()).toContain('June')
    expect(wrapper.find('button').exists()).toBe(false)
    await wrapper.setProps({ output: { decision: 'no', answers: [] } })
    expect(wrapper.text()).toContain('Skipped')
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('checks the absolute deadline before a delayed tick and releases the clock', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    try {
      const wrapper = await mountSuspended(ChatAsk, { props: { ...props, expiresAt: Date.now() + 5000 } })
      const timers = vi.getTimerCount()
      vi.setSystemTime(Date.now() + 6000)
      await wrapper.findAll('[data-slot=actions] button')[1]!.trigger('click')
      expect(wrapper.emitted('submit')).toBeUndefined()
      expect(wrapper.text()).toContain('Time expired')
      vi.advanceTimersByTime(1000)
      await nextTick()
      expect(vi.getTimerCount()).toBe(timers - 1)
      wrapper.unmount()
    } finally {
      vi.useRealTimers()
    }
  })
})
