import type { UIMessage } from 'ai'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ChatMessages from '../../src/runtime/components/ChatMessages.vue'
import { isPartStreaming } from '../../src/runtime/utils/ai'

describe('ChatMessages parts', () => {
  it('keeps part order and the original message when a partial answer stops and resumes', async () => {
    const question: UIMessage = { id: 'q', role: 'user', parts: [{ type: 'text', text: 'Compare' }] }
    const answer: UIMessage = {
      id: 'a',
      role: 'assistant',
      parts: [
        { type: 'text', state: 'streaming', text: '**May' },
        { type: 'source-url', sourceId: '1', url: 'https://example.org' },
        { type: 'data-extra', data: 'private' }
      ]
    }
    const wrapper = await mountSuspended(ChatMessages, {
      props: { messages: [question, answer], status: 'streaming', shouldScrollToBottom: false, autoScroll: false },
      slots: {
        part: ({ part, message, index, streaming }) => h('span', {
          'data-part': message.id + '-' + index,
          'data-active': part.type === 'text' && isPartStreaming(part, streaming)
        }, part.type === 'text' ? part.text : 'Unavailable')
      }
    })
    const parts = () => wrapper.findAll('[data-part]')
    expect(parts().map(el => el.attributes('data-part'))).toEqual(['q-0', 'a-0', 'a-1', 'a-2'])
    expect(wrapper.get('[data-part="a-0"]').attributes('data-active')).toBe('true')
    await wrapper.setProps({ status: 'ready' })
    expect(wrapper.get('[data-part="a-0"]').attributes('data-active')).toBe('false')
    expect(wrapper.text()).toContain('**May')
    expect(wrapper.text()).not.toContain('private')
    expect(wrapper.find('a').exists()).toBe(false)
    const resumed: UIMessage = { ...answer, parts: [{ type: 'text', state: 'streaming', text: '**May**' }] }
    await wrapper.setProps({ status: 'streaming', messages: [question, resumed] })
    expect(parts().map(el => el.text())).toEqual(['Compare', '**May**'])
    expect(wrapper.get('[data-part="a-0"]').attributes('data-active')).toBe('true')
  })
})
