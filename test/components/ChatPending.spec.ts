import { describe, it, expect, vi } from 'vitest'
import { nextTick } from 'vue'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatPending from '../../src/runtime/components/ChatPending.vue'
import { registerBuiltInIcons } from '../utils/registerBuiltInIcons'

registerBuiltInIcons()

describe('ChatPending', () => {
  it('keeps the clock outside the live region and requests cancellation', async () => {
    const wrapper = await mountSuspended(ChatPending, {
      props: { label: 'Waiting for CRM', metadata: { duration: 65 }, stoppable: true },
      slots: { leading: () => 'AI' }
    })
    expect(wrapper.get('[role=status]').text()).toBe('Waiting for CRM')
    expect(wrapper.text()).toContain('01:05')
    expect(wrapper.text()).toContain('AI')
    const stop = wrapper.get('button')
    expect(stop.attributes('type')).toBe('button')
    expect(stop.attributes('aria-label')).toBeTruthy()
    await stop.trigger('click')
    expect(wrapper.emitted('stop')).toHaveLength(1)
    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  it('starts at the supplied timestamp and stops updates for persisted durations', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    try {
      const wrapper = await mountSuspended(ChatPending, { props: { metadata: { startedAt: Date.now() - 4000 } } })
      const runningTimers = vi.getTimerCount()
      vi.advanceTimersByTime(1000)
      await nextTick()
      expect(wrapper.text()).toContain('00:05')
      expect(wrapper.find('button').exists()).toBe(false)
      await wrapper.setProps({ metadata: { duration: 0 } })
      expect(vi.getTimerCount()).toBe(runningTimers - 1)
      vi.advanceTimersByTime(2000)
      await nextTick()
      expect(wrapper.text()).toContain('00:00')
      wrapper.unmount()
    } finally {
      vi.useRealTimers()
    }
  })
})
