import { describe, it, expect } from 'vitest'
import { h } from 'vue'
import ChatPrompt from '../../src/runtime/components/ChatPrompt.vue'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatTurn, { type ChatTurnStep } from '../../src/runtime/components/ChatTurn.vue'
import { registerBuiltInIcons } from '../utils/registerBuiltInIcons'

registerBuiltInIcons()

describe('ChatTurn', () => {
  const steps: ChatTurnStep[] = [
    { id: 'one', label: 'Read deals', status: 'completed' },
    { id: 'two', label: 'Read invoices', status: 'error', detail: 'Access denied' }
  ]

  it('restores the summary and reveals steps in order', async () => {
    const wrapper = await mountSuspended(ChatTurn, {
      props: { status: 'completed', metadata: { duration: 73 }, steps, reasoning: 'Verify totals' },
      slots: { leading: () => 'AI', default: () => '12 deals' }
    })
    const trigger = wrapper.get('button')
    expect(trigger.text()).toContain('01:13')
    expect(trigger.text()).toContain('2')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    await trigger.trigger('click')
    expect(wrapper.emitted('update:open')).toEqual([[true]])
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('ol').text()).toMatch(/Read deals.*Read invoices/s)
    expect(wrapper.text()).toContain('Verify totals')
    expect(wrapper.text()).toContain('12 deals')
    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  it('keeps stop independent of a prompt with a queued draft', async () => {
    const wrapper = await mountSuspended(ChatPrompt, {
      props: { modelValue: 'Draft', queue: [], status: 'streaming' },
      slots: { footer: () => h(ChatTurn, { status: 'running', stoppable: true }) }
    })
    const turn = wrapper.getComponent(ChatTurn)
    const button = turn.get('button')
    expect(button.attributes('type')).toBe('button')
    await button.trigger('click')
    expect(turn.emitted('stop')).toHaveLength(1)
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('requests stop and preserves partial content for terminal states', async () => {
    const wrapper = await mountSuspended(ChatTurn, {
      props: { status: 'running', stoppable: true },
      slots: { default: () => 'Partial answer' }
    })
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('stop')).toHaveLength(1)
    for (const status of ['stopped', 'error', 'completed'] as const) {
      await wrapper.setProps({ status })
      expect(wrapper.find('button').exists()).toBe(false)
      expect(wrapper.text()).toContain('Partial answer')
    }
  })
})
