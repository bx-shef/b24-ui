import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, ref } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import { useChatDictation } from '../../docs/app/composables/useChatDictation'

function mountDictation(initial = 'Покажи', maxLength = 2000) {
  const recognizers: Array<{
    start: ReturnType<typeof vi.fn>
    stop: ReturnType<typeof vi.fn>
    abort: ReturnType<typeof vi.fn>
    onstart: () => void
    onend: () => void
    onerror: (event: { error: string }) => void
    onresult: (event: { resultIndex: number, results: Array<{ isFinal: boolean, 0: { transcript: string } }> }) => void
  }> = []
  vi.stubGlobal('SpeechRecognition', function () {
    const recognizer = { start: vi.fn(), stop: vi.fn(), abort: vi.fn(), onstart: vi.fn(), onend: vi.fn(), onerror: vi.fn(), onresult: vi.fn() }
    recognizers.push(recognizer)
    return recognizer
  })
  const input = ref(initial)
  const open = ref(true)
  let dictation!: ReturnType<typeof useChatDictation>
  const wrapper = mount(defineComponent({
    setup() {
      dictation = useChatDictation(input, open, maxLength)
      return () => null
    }
  }))
  return { wrapper, input, open, dictation, recognizers }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it.each([['Покажи', 'Покажи кнопку'], ['Покажи\n', 'Покажи\nкнопку']])('appends only final speech to %j', async (initial, expected) => {
  mockVisibility('visible')
  const { wrapper, input, recognizers, dictation } = mountDictation(initial)
  try {
    const recognition = recognizers[0]!
    expect(recognition.start).not.toHaveBeenCalled()
    await dictation.toggle()
    expect(recognition).toMatchObject({ lang: 'ru-RU', interimResults: false, continuous: false })
    recognition.onstart()
    const phrase = { isFinal: false, 0: { transcript: 'кнопку' } }
    recognition.onresult({ resultIndex: 0, results: [phrase] })
    expect(input.value).toBe(initial)
    await dictation.toggle()
    expect(recognition.stop).toHaveBeenCalledOnce()
    recognition.onresult({ resultIndex: 0, results: [{ ...phrase, isFinal: true }] })
    recognition.onend()
    expect(input.value).toBe(expected)
    expect(dictation.dictating.value).toBe(false)
  } finally {
    wrapper.unmount()
  }
})

function mockVisibility(initial: DocumentVisibilityState) {
  let value = initial
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => value)
  return (next: DocumentVisibilityState) => {
    value = next
    document.dispatchEvent(new Event('visibilitychange'))
  }
}

it('cancels pending permission and ignores late results after closing or hiding the chat', async () => {
  const changeVisibility = mockVisibility('visible')
  const { wrapper, open, input, recognizers, dictation } = mountDictation()
  try {
    await dictation.toggle()
    const previous = recognizers[0]!
    open.value = false
    expect(previous.abort).toHaveBeenCalledOnce()
    previous.onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: 'лишнее' } }] })
    expect(input.value).toBe('Покажи')
    open.value = true
    await dictation.toggle()
    expect(recognizers).toHaveLength(2)
    recognizers[1]!.onstart()
    changeVisibility('hidden')
    await flushPromises()
    expect(recognizers[1]!.abort).toHaveBeenCalledOnce()
    expect(dictation.dictating.value).toBe(false)
  } finally {
    wrapper.unmount()
  }
})

it('keeps the draft on microphone denial or an oversized phrase', async () => {
  mockVisibility('visible')
  const { wrapper, input, recognizers, dictation } = mountDictation('Покажи', 10)
  try {
    await dictation.toggle()
    recognizers[0]!.onerror({ error: 'not-allowed' })
    expect(dictation.message.value).toContain('доступ к микрофону')
    await dictation.toggle()
    recognizers[1]!.onstart()
    recognizers[1]!.onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: 'кнопку' } }] })
    recognizers[1]!.onend()
    expect(dictation.message.value).toContain('до 10 знаков')
    expect(input.value).toBe('Покажи')
  } finally {
    wrapper.unmount()
  }
})
