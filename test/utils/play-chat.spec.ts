import { afterEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import PlayChat from '../../playgrounds/repl/src/components/PlayChat.vue'

function mountChat(code: string) {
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
  return chat
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('explains the current App.vue without sending the draft or applying a replacement', async () => {
  const code = '<template><B24Input /></template>'
  const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ message: 'Поле ввода', code: '<template />', sources: [{ name: 'B24Input', slug: 'input' }] }))
  const chat = mountChat(code)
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
    expect(chat.get('a').attributes('href')).toBe('../docs/components/input/')
    expect(chat.emitted('apply')).toBeUndefined()
    expect(chat.find('details').exists()).toBe(false)
  } finally {
    chat.unmount()
    request.mockRestore()
  }
})

it('adds only final speech to the draft, never submits and ignores late results after closing', async () => {
  const request = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected request'))
  let recognizer = {
    start: vi.fn(),
    stop: vi.fn(),
    abort: vi.fn(),
    onstart: vi.fn(),
    onresult: vi.fn(),
    onend: vi.fn(),
    onerror: vi.fn()
  }
  vi.stubGlobal('SpeechRecognition', vi.fn(function () {
    recognizer = { ...recognizer }
    return recognizer
  }))
  const chat = mountChat('<template />')
  try {
    await chat.get('textarea').setValue('Собери')
    const button = (label: string) => chat.findAll('button').find(b => b.text() === label)!
    expect(recognizer.start).not.toHaveBeenCalled()
    await button('Диктовать').trigger('click')
    expect(recognizer).toMatchObject({ lang: 'ru-RU', continuous: false, interimResults: false })
    recognizer.onstart()
    const phrase = { isFinal: true, 0: { transcript: 'кнопку' } }
    recognizer.onresult({ resultIndex: 0, results: [{ ...phrase, isFinal: false }] })
    await flushPromises()
    expect(chat.get('textarea').element.value).toBe('Собери')
    expect(button('Отправить').element.disabled).toBe(true)
    await button('Стоп').trigger('click')
    recognizer.onresult({ resultIndex: 0, results: [phrase] })
    recognizer.onend()
    await flushPromises()
    expect(chat.get('textarea').element.value).toBe('Собери кнопку')
    await button('Диктовать').trigger('click')
    const previous = recognizer
    recognizer.onerror({ error: 'not-allowed' })
    await flushPromises()
    expect(chat.text()).toContain('доступ к микрофону')
    await button('Диктовать').trigger('click')
    previous.onend()
    await flushPromises()
    expect(button('Отправить').element.disabled).toBe(true)
    recognizer.abort.mockClear()
    await chat.setProps({ open: false })
    expect(recognizer.abort).toHaveBeenCalledTimes(1)
    recognizer.onstart()
    recognizer.onresult({ resultIndex: 0, results: [phrase] })
    recognizer.onend()
    await flushPromises()
    expect(recognizer.stop).toHaveBeenCalledTimes(1)
    expect(recognizer.abort).toHaveBeenCalled()
    expect(chat.get('textarea').element.value).toBe('Собери кнопку')
    expect(request).not.toHaveBeenCalled()
  } finally {
    chat.unmount()
  }
})

it('cancels a pending microphone request on unmount', async () => {
  const abort = vi.fn()
  vi.stubGlobal('SpeechRecognition', vi.fn(function () {
    return { start: vi.fn(), abort }
  }))
  const chat = mountChat('<template />')
  await flushPromises()
  await chat.findAll('button').find(b => b.text() === 'Диктовать')!.trigger('click')
  chat.unmount()
  expect(abort).toHaveBeenCalledTimes(1)
})
