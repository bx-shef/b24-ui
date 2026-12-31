import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { h } from 'vue'
import type { Component } from 'vue'
import Input from '../../src/runtime/components/Input.vue'
import Textarea from '../../src/runtime/components/Textarea.vue'
import InputTags from '../../src/runtime/components/InputTags.vue'
import InputMenu from '../../src/runtime/components/InputMenu.vue'

describe('clicking inside a field', () => {
  for (const [name, field] of Object.entries({ Input, Textarea, InputTags, InputMenu })) {
    it(`focuses ${name} when clicking plain slot content`, async () => {
      const wrapper = await mountSuspended({ render: () => h(field as Component, {}, { leading: () => h('span', { 'data-plain': '' }, 'Text') }) })
      await wrapper.get('[data-plain]').trigger('click')
      expect(document.activeElement).toBe(wrapper.get('input, textarea').element)
    })
  }

  it('does not steal focus from controls inside a slot', async () => {
    const wrapper = await mountSuspended(Input, {
      slots: { leading: () => h('button', { type: 'button' }, [h('span', { 'data-action': '' })]) }
    })
    const button = wrapper.get('button')
    button.element.focus()
    await wrapper.get('[data-action]').trigger('click')
    expect(document.activeElement).toBe(button.element)
  })

  it('respects cancellation and disabled state', async () => {
    const wrapper = await mountSuspended(Input, {
      slots: { leading: () => h('span', { onClick: (event: MouseEvent) => event.preventDefault() }, 'Cancel') }
    })
    const input = wrapper.get('input').element
    await wrapper.get('[data-slot="leading"] span').trigger('click')
    expect(document.activeElement).not.toBe(input)
    await wrapper.setProps({ disabled: true })
    await wrapper.get('[data-slot="leading"]').trigger('click')
    expect(document.activeElement).not.toBe(input)
  })

  it('leaves a nested field focused', async () => {
    const wrapper = await mountSuspended(Input, {
      slots: { trailing: () => h(Textarea as Component, {}, { leading: () => h('span', { 'data-inner': '' }) }) }
    })
    await wrapper.get('[data-inner]').trigger('click')
    expect(document.activeElement).toBe(wrapper.get('textarea').element)
  })
})
