import { describe, it, expect, vi } from 'vitest'
import { nextTick } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { axe } from 'vitest-axe'
import ChatApproval, { type ChatApprovalAction } from '../../src/runtime/components/ChatApproval.vue'
import { registerBuiltInIcons } from '../utils/registerBuiltInIcons'

registerBuiltInIcons()
const row: ChatApprovalAction = {
  id: 'order',
  title: 'Order #7',
  fields: [{ label: 'Limit', before: '10', after: '0' }, { label: 'Notify', after: 'false' }]
}
const props = { approvalId: 'a', actions: [row] }
const list = (n: number) => Array.from({ length: n }, (_, i) => ({ ...row, id: String(i) }))

describe('ChatApproval', () => {
  it('shows exact values and emits only one decision per request', async () => {
    const wrapper = await mountSuspended(ChatApproval, { props })
    expect(wrapper.findAll('dd bdi').map(n => n.text())).toEqual(['10', '0', 'false'])
    expect(await axe(wrapper.element)).toHaveNoViolations()
    const [approve, reject] = wrapper.findAll('button')
    await Promise.all([approve!.trigger('click'), reject!.trigger('click')])
    expect(wrapper.emitted('approve')).toEqual([['a']])
    expect(wrapper.emitted('reject')).toBeUndefined()
    expect(wrapper.find('button').exists()).toBe(false)
    await wrapper.setProps({ approvalId: 'b', actions: list(50) })
    expect(wrapper.findAll('li')).toHaveLength(50)
    await wrapper.findAll('button')[1]!.trigger('click')
    expect(wrapper.emitted('reject')).toEqual([['b']])
    await wrapper.setProps(props)
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.text()).toContain('Approved')
    await wrapper.setProps({ approvalId: 'c', decision: 'rejected' })
    await wrapper.setProps({ decision: undefined })
    expect(wrapper.text()).toContain('Rejected')
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('replaces a focused confirmation when the request changes', async () => {
    const wrapper = await mountSuspended(ChatApproval, { props, attachTo: document.body })
    const button = wrapper.get('button').element
    button.focus()
    expect(document.activeElement).toBe(button)
    await wrapper.setProps({ approvalId: 'b' })
    expect(wrapper.get('button').element).not.toBe(button)
    expect(document.activeElement).not.toBe(wrapper.get('button').element)
    expect(wrapper.emitted('approve')).toBeUndefined()
    wrapper.unmount()
  })

  it('blocks incomplete, duplicated, oversized and changed actions', async () => {
    const wrapper = await mountSuspended(ChatApproval, { props })
    for (const actions of [[], [row, row], list(51), [{ ...row, fields: [] }], [{ ...row, title: 'Order #8' }]]) {
      await wrapper.setProps({ actions })
      expect(wrapper.find('button').exists()).toBe(false)
      expect(wrapper.text()).toContain('Review required')
    }
  })

  it('restores progress and partial refusal without asking again', async () => {
    const rows = list(2)
    const wrapper = await mountSuspended(ChatApproval, { props: {
      ...props, expiresAt: 1, actions: [{ ...rows[0]!, status: 'success' }, { ...rows[1]!, status: 'running' }]
    } })
    expect(wrapper.get('[role=status]').text()).toContain('1/2')
    await wrapper.setProps({ actions: [{ ...rows[0]!, status: 'success' }, { ...rows[1]!, status: 'rejected', result: 'Locked' }] })
    expect(wrapper.get('[role=status]').text()).toBe('Completed · 1/2 · Rejected · 1/2')
    expect(wrapper.text()).toContain('Locked')
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('rechecks expiry synchronously and clears the timer', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    try {
      const wrapper = await mountSuspended(ChatApproval, { props: { ...props, expiresAt: Date.now() + 5000 } })
      const timers = vi.getTimerCount()
      vi.setSystemTime(Date.now() + 5000)
      await wrapper.get('button').trigger('click')
      await nextTick()
      expect(wrapper.emitted('approve')).toBeUndefined()
      expect(wrapper.text()).toContain('Time expired')
      expect(vi.getTimerCount()).toBe(timers - 1)
      wrapper.unmount()
    } finally {
      vi.useRealTimers()
    }
  })
})
