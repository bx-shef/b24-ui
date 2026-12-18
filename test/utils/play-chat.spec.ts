import { expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import PlayChat from '../../playgrounds/repl/src/components/PlayChat.vue'

it('explains the current App.vue without sending the draft or applying a replacement', async () => {
  const code = '<template><B24Input /></template>'
  const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ message: 'Поле ввода', code: '<template />' }))
  const chat = mount(PlayChat, {
    props: { code, initial: true, vision: false, open: true },
    global: {
      stubs: {
        Sidebar: { template: '<aside><slot /></aside>' },
        ChatPrompt: {
          props: ['modelValue'],
          template: `<div><textarea :value="modelValue" @input="$emit('update:modelValue', $event.target.value)" /><slot name="footer" /></div>`
        },
        Button: { props: ['label', 'disabled'], template: '<button :disabled="disabled">{{ label }}</button>' },
        Tooltip: true
      }
    }
  })
  try {
    const button = (label: string) => chat.findAll('button').find(b => b.text() === label)!
    expect(button('Прикрепить скриншот').element.disabled).toBe(true)
    expect(chat.find('input[type=file]').exists()).toBe(false)
    await chat.get('textarea').setValue('Черновик')
    expect(request).not.toHaveBeenCalled()
    await button('Разобрать пример с AI').trigger('click')
    await flushPromises()
    const body = JSON.parse(String(request.mock.calls[0]![1]!.body))
    expect(body).toMatchObject({ code, explain: true })
    expect(body.prompt).not.toContain('Черновик')
    expect(body).not.toHaveProperty('image')
    expect(chat.get('textarea').element.value).toBe('Черновик')
    expect(chat.text()).toContain('Поле ввода')
    expect(chat.emitted('apply')).toBeUndefined()
    expect(chat.find('details').exists()).toBe(false)
  } finally {
    chat.unmount()
    request.mockRestore()
  }
})
