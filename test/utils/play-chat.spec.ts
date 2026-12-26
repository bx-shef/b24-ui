import * as compiler from 'vue/compiler-sfc'
import { prepareChange, UnchangedEdit } from '../../playgrounds/repl/src/playEditor'
import * as measurement from '../../playgrounds/repl/src/playMeasure'
import { afterEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import PlayChat from '../../playgrounds/repl/src/components/PlayChat.vue'

function mountChat(code: string) {
  const chat = mount(PlayChat, {
    props: { code, synchronized: () => true, prepare: async (_: string, result: { code?: string }) => result.code ?? '', initial: true, vision: false, open: true },
    global: {
      stubs: {
        Sidebar: { template: '<aside><slot /></aside>' },
        ChatPrompt: {
          props: ['modelValue'],
          template: `<form @submit.prevent="$emit('submit')"><textarea :value="modelValue" @input="$emit('update:modelValue', $event.target.value)" /><slot name="footer" /></form>`
        },
        ChatPromptSubmit: { props: ['disabled', 'status'], template: `<button v-if="status === 'submitted'" type="button" @click="$emit('stop')">Стоп</button><button v-else :disabled="disabled">Отправить</button>` },
        Button: { props: ['label', 'disabled'], template: '<button :disabled="disabled">{{ label }}</button>' },
        Select: { template: '<button @click="$emit(\'update:modelValue\', \'10\')">Цель</button>' },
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
    const button = (label: string) => chat.findAll('button').find(b => (b.text() || b.attributes('aria-label')) === label)!
    expect(button('Прикрепить скриншот')).toBeUndefined()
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
    const button = (label: string) => chat.findAll('button').find(b => (b.text() || b.attributes('aria-label')) === label)!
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
  await chat.findAll('button').find(b => b.attributes('aria-label') === 'Диктовать')!.trigger('click')
  chat.unmount()
  expect(abort).toHaveBeenCalledTimes(1)
})

it.each(['stop', 'manual', 'unsaved'])('keeps drafts and rejects late responses after %s', async (action) => {
  let finish!: (response: Response) => void
  const request = vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise((resolve) => {
    finish = resolve
  }))
  const chat = mountChat('before')
  try {
    await chat.get('textarea').setValue('Измени')
    await chat.get('form').trigger('submit')
    if (action === 'stop') {
      await chat.get('button[aria-label="Остановить"]').trigger('click')
      expect(request.mock.calls[0]![1]!.signal?.aborted).toBe(true)
    } else if (action === 'manual') await chat.setProps({ code: 'new' })
    else await chat.setProps({ synchronized: () => false })
    finish(Response.json({ message: 'OK', code: 'obsolete' }))
    await flushPromises()
    expect(chat.emitted('apply')).toBeUndefined()
    expect(chat.get('textarea').element.value).toBe('Измени')
  } finally {
    chat.unmount()
  }
})

it('protects questions even if the model proposes changes', async () => {
  const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ message: 'OK', changes: [{}] }))
  const chat = mountChat('before')
  try {
    await chat.findAll('button').find(b => b.text() === 'Изменить')!.trigger('click')
    await chat.get('textarea').setValue('Как работает?')
    await chat.get('form').trigger('submit')
    await flushPromises()
    expect(JSON.parse(String(request.mock.calls[0]![1]!.body)).explain).toBe(true)
    expect(chat.emitted('apply')).toBeUndefined()
    expect(chat.get('textarea').element.value).toBe('')
  } finally {
    chat.unmount()
  }
})

it.each([
  ['Подскажи, за что отвечает этот слот', true],
  ['Можешь заменить подпись кнопки?', false],
  ['Проверь и исправь цвет кнопки', false],
  ['Проверь UX и исправь.', false],
  ['Проверь UX и исправь', false],
  ['UX-аудит', true],
  ['Аудит UX', true],
  ['Разбери пример', true]
] as const)('routes %s in edit mode', async (text, explain) => {
  const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ message: 'OK' }))
  const chat = mountChat('before')
  try {
    await chat.get('textarea').setValue(text)
    await chat.get('form').trigger('submit')
    await flushPromises()
    expect(JSON.parse(String(request.mock.calls[0]![1]!.body)).explain).toBe(explain)
  } finally {
    chat.unmount()
  }
})

it('accepts a pending replacement by text without another provider call', async () => {
  const before = '<template>Первый</template>'
  const code = '<template>Второй</template>'
  const chat = mountChat(before)
  const provider = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ message: 'Предлагаю замену', code }))
  try {
    await chat.setProps({ initial: false })
    await chat.get('textarea').setValue('Замени пример')
    await chat.get('form').trigger('submit')
    await flushPromises()
    expect(chat.emitted('apply')).toBeUndefined()
    await chat.get('textarea').setValue('Примени')
    await chat.get('form').trigger('submit')
    await flushPromises()
    expect(chat.emitted('apply')).toEqual([[code]])
    expect(provider.mock.calls.map(([, init]) => JSON.parse(String(init?.body)).prompt)).toEqual(['Замени пример'])
  } finally {
    chat.unmount()
  }
})

it('asks once for a real operation when a follow-up only promises a change', async () => {
  const chat = mountChat('<template />')
  const provider = vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json({ message: 'Слот уже иконки. Могу заменить character на статический контур. Текст сохранится.' }))
    .mockResolvedValueOnce(Response.json({ message: 'Сейчас сделаю' }))
    .mockResolvedValueOnce(Response.json({ message: 'Уменьшить', code: '<template>80</template>' }))
  try {
    for (const text of ['Что улучшить в SVG?', 'Хочу - делай']) {
      await chat.get('textarea').setValue(text)
      await chat.get('form').trigger('submit')
      await flushPromises()
    }
    expect(provider).toHaveBeenCalledTimes(3)
    expect(JSON.parse(String(provider.mock.calls[1]![1]!.body)).prompt).toContain('Контекст SVG. Могу заменить character')
    expect(chat.emitted('apply')).toEqual([['<template>80</template>']])
    expect(chat.text()).not.toContain('Сейчас сделаю')
  } finally {
    chat.unmount()
  }
})

it.each(['replacement', 'offer', 'reference'])('does not replay a rejected or missing suggestion (%s)', async (kind) => {
  const chat = mountChat('<template />')
  const provider = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(kind === 'replacement'
    ? { message: 'Предлагаю заменить код', code: '<template>Итог</template>', confirm: true }
    : { message: kind === 'offer' ? 'Предлагаю заменить иконку SVG' : 'Справка о кнопке' }))
  try {
    for (const text of kind === 'reference' ? ['Как работает?', 'Да'] : ['Собери новый пример', 'Нет', 'Да']) {
      await chat.get('textarea').setValue(text)
      await chat.get('form').trigger('submit')
      await flushPromises()
    }
    expect(chat.emitted('apply')).toBeUndefined()
    expect(provider).toHaveBeenCalledTimes(1)
    expect(chat.text()).toContain('Уточните, какую правку применить')
  } finally {
    chat.unmount()
  }
})

it.each(['fresh', 'input', 'link', 'confirm', 'edit', 'defer', 'review failed', 'stale'])('limits first-build restart to an untouched starter (%s)', async (mode) => {
  const chat = mountChat('before')
  vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json({ message: 'Готово', code: 'after', confirm: mode === 'confirm' }, { headers: { 'x-play-review': '1' } }))
    .mockResolvedValueOnce(mode === 'review failed' ? new Response('', { status: 502 }) : Response.json({ message: 'OK' }))
  const canStart = vi.fn(async (_committed: () => boolean) => {
    if (mode === 'stale') await chat.setProps({ code: 'manual' })
    return mode !== 'input'
  })
  try {
    await chat.setProps({
      initial: mode !== 'link', compatible: () => false, canStart,
      onApply: (code: string) => chat.setProps({ code })
    } as any)
    await chat.get('textarea').setValue(mode === 'edit' ? 'Измени заголовок' : mode === 'defer' ? 'Собери карточку, но пока не применяй' : 'Собери карточку')
    await chat.get('form').trigger('submit')
    await flushPromises()
    if (mode === 'fresh') {
      expect(chat.emitted('apply')).toEqual([['after']])
      await chat.get('textarea').setValue('Верни как было')
      await chat.get('form').trigger('submit')
      await flushPromises()
      expect(chat.text()).toContain('Пример будет перезапущен')
      expect(chat.emitted('apply')).toHaveLength(1)
    } else {
      expect(chat.emitted('apply')).toBeUndefined()
      expect(chat.text()).toContain(mode === 'stale' ? 'Код изменился' : 'Пример будет перезапущен')
    }
    expect(canStart).toHaveBeenCalledTimes(['fresh', 'input', 'stale'].includes(mode) ? 1 : 0)
    if (canStart.mock.calls.length) expect(canStart.mock.calls[0]![0]()).toBe(mode === 'fresh')
  } finally {
    chat.unmount()
  }
})

it('warns before an operation which would restart the preview', async () => {
  const chat = mountChat('<template>До</template>')
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ message: 'Поле', append: '<B24Input />' }))
  try {
    await chat.setProps({ compatible: () => false, prepare: async () => '<template>После</template>' })
    await chat.get('textarea').setValue('Добавь поле с новой переменной')
    await chat.get('form').trigger('submit')
    await flushPromises()
    expect(chat.text()).toContain('Пример будет перезапущен')
    expect(chat.emitted('apply')).toBeUndefined()
  } finally {
    chat.unmount()
  }
})

it('retains undo and redo direction across restart confirmation', async () => {
  const chat = mountChat('before')
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ message: 'Изменение', code: 'after' }))
  try {
    await chat.setProps({ compatible: () => false, onApply: (code: string) => chat.setProps({ code }) } as any)
    const send = async (text: string) => {
      await chat.get('textarea').setValue(text)
      await chat.get('form').trigger('submit')
      await flushPromises()
    }
    await send('Замени пример')
    await send('Примени')
    await send('Верни как было')
    expect(chat.text()).toContain('Пример будет перезапущен')
    expect(chat.emitted('apply')).toEqual([['after']])
    await send('Примени')
    expect(chat.emitted('apply')).toEqual([['after'], ['before']])
    await chat.findAll('button').find(b => b.text() === 'Повторить')!.trigger('click')
    expect(chat.text()).toContain('Пример будет перезапущен')
    expect(chat.emitted('apply')).toHaveLength(2)
    await send('Примени')
    expect(chat.emitted('apply')).toEqual([['after'], ['before'], ['after']])
  } finally {
    chat.unmount()
  }
})

it('blocks stale selection even when the edit does not shift the offset', async () => {
  const request = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected request'))
  const chat = mountChat('<template><B24Button label="OK" /></template>')
  try {
    await chat.setProps({ choices: [{ component: 'B24Button', id: '1:10', offset: 10, index: 0, label: 'OK', repeated: false }] })
    await chat.findAll('button').find(b => b.text() === 'Цель')!.trigger('click')
    await chat.setProps({ code: '<template><B24Button label="Да" /></template>' })
    expect(chat.text()).toContain('Выберите компонент заново')
    await chat.get('textarea').setValue('Измени подпись')
    await chat.get('form').trigger('submit')
    expect(request).not.toHaveBeenCalled()
  } finally {
    chat.unmount()
  }
})

it('shows only the final draft and undoes generation and correction in one step', async () => {
  const chat = mountChat('original')
  const request = vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json({ message: 'Черновик', code: 'draft' }, { headers: { 'x-play-review': '1' } }))
    .mockResolvedValueOnce(Response.json({ message: 'Нет имени', ops: [{ component: 'B24Button', op: 'set' }] }))
    .mockResolvedValueOnce(Response.json({ message: 'Проверено' }))
  try {
    await chat.setProps({
      prepare: async (_: string, result: { code?: string }) => result.code ?? 'corrected',
      onApply: (code: string) => { void chat.setProps({ code }) }
    })
    await chat.get('textarea').setValue('Собери диалог')
    await chat.get('form').trigger('submit')
    await flushPromises()
    expect(request.mock.calls.map(call => JSON.parse(String(call[1]?.body)).code)).toEqual(['original', 'draft', 'corrected'])
    expect(chat.emitted('apply')).toEqual([['corrected']])
    await chat.get('textarea').setValue('Верни как было')
    await chat.get('form').trigger('submit')
    await flushPromises()
    expect(chat.emitted('apply')).toEqual([['corrected'], ['original']])
    expect(request).toHaveBeenCalledTimes(3)
  } finally {
    chat.unmount()
  }
})

it('keeps a screenshot audit read-only even for a selected button', async () => {
  const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ message: 'Аудит', ops: [{ op: 'set', component: 'B24Button', props: { label: 'Новое' } }] }))
  const chat = mountChat('<template><B24Button label="OK" /></template>')
  try {
    vi.stubGlobal('createImageBitmap', async () => ({ width: 50, height: 50, close: vi.fn() }))
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect: vi.fn(), drawImage: vi.fn() } as unknown as CanvasRenderingContext2D)
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,test')
    const prepare = vi.fn()
    await chat.setProps({ prepare, vision: true, choices: [{ component: 'B24Button', id: '1:10', offset: 10, index: 0, label: 'OK', repeated: false }] })
    await chat.findAll('button').find(b => b.text() === 'Цель')!.trigger('click')
    const file = chat.get('input[type=file]')
    Object.defineProperty(file.element, 'files', { value: [new File(['frame'], 'a.png', { type: 'image/png' })] })
    await file.trigger('change')
    await flushPromises()
    await chat.get('textarea').setValue('Проверь UX')
    await chat.get('form').trigger('submit')
    await flushPromises()
    const body = JSON.parse(String(request.mock.calls[0]![1]!.body))
    expect(body).toMatchObject({ frameAudit: true, image: 'data:image/jpeg;base64,test' })
    expect(body.prompt).toContain('Выбран B24Button')
    expect(prepare).not.toHaveBeenCalled()
  } finally {
    chat.unmount()
  }
})

it.each(['apply', 'approve', 'reject', 'stale', 'no operation', 'not acknowledged', 'restart'] as const)('binds repair to one audit and the current editor (%s)', async (mode) => {
  const before = '<template><B24PromoModal primary-label="Да" secondary-label="Нет">Открыть</B24PromoModal></template>'
  const chat = mountChat(before)
  const provider = vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json({ message: (mode === 'no operation' ? '' : 'primary-label. ') + 'Нет кнопок. Предлагаю перенести обе кнопки в слот #actions и сохранить уведомление.' }))
    .mockImplementation(async () => Response.json(mode === 'no operation'
      ? { message: 'Уже сделано' }
      : { message: 'Перенос действий', ops: [{ op: 'promoActions', component: 'B24PromoModal', index: 0 }] }))
  const send = async (text: string) => {
    await chat.get('textarea').setValue(text)
    await chat.get('form').trigger('submit')
    await flushPromises()
  }
  try {
    const { prepareChange } = await import('../../playgrounds/repl/src/playEditor')
    const { targets } = await import('../../playgrounds/repl/src/playTarget')
    const compiler = await import('vue/compiler-sfc')
    await chat.setProps({
      initial: false,
      choices: targets(compiler.parse(before)),
      compatible: () => mode !== 'restart',
      prepare: async (code: string, result: Parameters<typeof prepareChange>[2]) => prepareChange(compiler, code, result),
      onApply: (code: string) => mode !== 'not acknowledged' && chat.setProps({ code })
    } as any)
    await send('Проанализируй интерфейс')
    expect(chat.emitted('apply')).toBeUndefined()
    if (mode === 'reject') await send('Нет')
    if (mode === 'stale') await chat.setProps({ code: before + '<!-- вручную -->' })
    await send(mode === 'approve' ? 'Да' : 'Исправь')
    if (mode === 'apply' || mode === 'approve') {
      expect(chat.props('code')).toContain('#actions')
      expect(chat.props('code')).not.toContain('primary-label')
      await send('Верни как было')
      expect(chat.props('code')).toBe(before)
    } else {
      expect(chat.props('code')).toContain('primary-label')
      if (mode === 'restart') {
        expect(chat.text()).toContain('подтвердить перезапуск')
        await send('Нет')
      }
      if (mode === 'reject' || mode === 'stale') expect(chat.text()).toContain('Уточните')
      if (mode === 'no operation') {
        expect(chat.text()).not.toContain('Уже сделано')
        expect(chat.text()).toContain('две попытки')
      }
      if (mode === 'not acknowledged') expect(chat.text()).toContain('Редактор не подтвердил')
      else expect(chat.emitted('apply')).toBeUndefined()
    }
    expect(provider).toHaveBeenCalledTimes(mode === 'no operation' ? 3 : 1)
  } finally {
    chat.unmount()
  }
})

it.each(['stop', 'conflict', 'one', 'second audit'])('never applies a hidden or superseded proposal after %s', async (mode) => {
  const chat = mountChat('before')
  const message = mode === 'conflict'
    ? 'primary-label, #actions. Предлагаю исправить фокус.'
    : mode === 'one' ? 'primary-label. Предлагаю перенести в #actions только основную кнопку.' : 'primary-label. Предлагаю перенести обе кнопки в #actions.'
  const request = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({ message }))
    .mockResolvedValueOnce(new Response(null, { status: 502 }))
  const pending = Promise.withResolvers<string>()
  const prepare = vi.fn(async () => mode === 'stop' ? pending.promise : 'next')
  const send = async (text: string) => {
    await chat.get('textarea').setValue(text)
    await chat.get('form').trigger('submit')
    await flushPromises()
  }
  try {
    await chat.setProps({ prepare, choices: [{ component: 'B24PromoModal', index: 0, id: '1', offset: 10, label: 'Окно', repeated: false }] })
    await send('Проверь UX')
    if (mode === 'stop') {
      expect(prepare).toHaveBeenCalledOnce()
      await chat.get('button[aria-label="Остановить"]').trigger('click')
      pending.resolve('next')
      await flushPromises()
    }
    if (mode === 'second audit') await send('Проверь UX снова')
    await send('Исправь')
    expect(chat.emitted('apply')).toBeUndefined()
    expect(request).toHaveBeenCalledTimes(mode === 'stop' ? 1 : 2)
    if (mode === 'conflict' || mode === 'one') {
      expect(prepare).not.toHaveBeenCalled()
      request.mockResolvedValueOnce(new Response(null, { status: 429 }))
      await send('Исправь')
      expect(request).toHaveBeenCalledTimes(3)
    } else expect(chat.text()).toContain('Уточните')
  } finally {
    chat.unmount()
  }
})

it('reports missing measurements after the user accepts a reviewed replacement', async () => {
  const chat = mountChat('before')
  vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({ message: 'Замена', code: 'after', confirm: true }))
  try {
    await chat.setProps({ initial: false, onApply: (code: string) => chat.setProps({ code }) })
    const send = async (text: string) => {
      await chat.get('textarea').setValue(text)
      await chat.get('form').trigger('submit')
      await flushPromises()
    }
    await send('Проверь UX и исправь')
    expect(chat.text()).not.toContain('проверьте вручную')
    await send('Примени')
    expect(chat.props('code')).toBe('after')
    expect(chat.text()).toContain('проверьте вручную')
  } finally {
    chat.unmount()
  }
})

it.each(['ops', 'changes'])('keeps the same static target across consecutive %s edits', async (key) => {
  const chat = mountChat('before')
  const request = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({
    message: 'OK', [key]: [{ op: 'set', component: 'B24Button', index: 0, prop: 'label', value: 'OK' }]
  }))
  try {
    await chat.setProps({
      choices: [{ component: 'B24Button', id: '1:10', offset: 10, index: 0, label: 'OK', repeated: false }],
      prepare: async (code: string) => code + '!',
      onApply: (code: string) => chat.setProps({ code })
    } as any)
    await chat.findAll('button').find(b => b.text() === 'Цель')!.trigger('click')
    for (const label of ['Да', 'Нет']) {
      await chat.get('textarea').setValue('Измени подпись на ' + label)
      await chat.get('form').trigger('submit')
      await flushPromises()
    }
    expect(chat.emitted('apply')).toEqual([['before!'], ['before!!']])
    expect(JSON.parse(String(request.mock.calls[1]![1]!.body)).prompt).toContain('Выбран B24Button, index 0')
  } finally {
    chat.unmount()
  }
})

it('asks before restarting the editor and reports a conflicted undo in the reopened chat', async () => {
  const chat = mountChat('editor')
  const request = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected request'))
  const commitAction = vi.fn(async (_expected: string, code: string, _siblings: string, undo: boolean) => {
    if (undo) throw new Error('Файл занят или изменён вручную')
    await chat.setProps({ code })
  })
  try {
    await chat.setProps({ planAction: () => ({ after: 'new', siblings: '[]' }), commitAction })
    const send = async (text: string) => {
      await chat.get('textarea').setValue(text)
      await chat.get('form').trigger('submit')
      await flushPromises()
    }
    await send('Добавь кнопку «Сократи выделенное» без обращения к API')
    expect(chat.text()).toContain('Пример будет перезапущен')
    expect(commitAction).not.toHaveBeenCalled()
    await send('Примени')
    expect(commitAction).toHaveBeenCalledOnce()
    await send('Верни как было')
    await send('Примени')
    expect(chat.text()).toContain('Файл занят или изменён вручную')
    expect(request).not.toHaveBeenCalled()
  } finally {
    chat.unmount()
  }
})

it('does not send a local editor command to the model with a selected target', async () => {
  const chat = mountChat('editor')
  const request = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected request'))
  try {
    await chat.setProps({ choices: [{ component: 'B24Editor', id: '1:10', offset: 10, index: 0, label: 'Editor', repeated: false }] })
    await chat.findAll('button').find(b => b.text() === 'Цель')!.trigger('click')
    await chat.get('textarea').setValue('Добавь кнопку «Сократи выделенное» без обращения к API')
    await chat.get('form').trigger('submit')
    expect(request).not.toHaveBeenCalled()
    expect(chat.text()).toContain('Запрос не отправлен')
  } finally {
    chat.unmount()
  }
})

const emptyBadge = `<script setup lang="ts">
import { ref as playRef } from 'vue'
const play_saved = playRef("")
</script>
<template><B24Card><B24Button label="Сохранить" @click="play_saved = 'Готово'" /><B24Badge label="Клиент" /><B24Badge :label="play_saved" /></B24Card></template>`

it('hides only an unambiguous generated empty result, never a supplied expression', async () => {
  const { prepareChange } = await import('../../playgrounds/repl/src/playEditor')
  const compiler = await import('vue/compiler-sfc')
  const change = (code: string) => prepareChange(compiler, code, { hideEmptyBadge: true })
  const after = change(emptyBadge)
  expect(after).toBe(emptyBadge.replace(':label=', 'v-if="play_saved !== \'\'" :label='))
  const { descriptor } = compiler.parse(after)
  expect(compiler.compileScript(descriptor, { id: 'badge', inlineTemplate: true }).content).toContain('play_saved')
  const { ref } = await import('vue')
  const example = mount({
    template: descriptor.template!.content,
    setup: () => ({ play_saved: ref('') }),
    components: {
      B24Card: { template: '<div><slot /></div>' },
      B24Button: { template: '<button />' },
      B24Badge: { props: ['label'], template: '<span>{{ label }}</span>' }
    }
  })
  try {
    expect(example.findAll('span')).toHaveLength(1)
    expect(example.text()).toBe('Клиент')
    await example.get('button').trigger('click')
    expect(example.findAll('span').map(span => span.text())).toEqual(['Клиент', 'Готово'])
  } finally {
    example.unmount()
  }
  for (const bad of [
    after, emptyBadge.replaceAll('B24Card', 'B24Popover'), emptyBadge.replace('playRef("")', 'playRef("Да")'),
    emptyBadge.replace(':label=', 'v-show="visible" :label='),
    emptyBadge.replace('play_saved" />', 'play_saved()" />'),
    emptyBadge.replace('label="Клиент"', ':label="play_saved"'),
    emptyBadge.replace('<B24Card>', '<B24Card v-for="play_saved in rows">')
  ]) expect(() => change(bad)).toThrow()
})

it.each([true, false, 'stale', 'extended', 'mismatch', 'other'])('handles local badge audit preparation (%s) without a second provider request', async (valid) => {
  const { prepareChange } = await import('../../playgrounds/repl/src/playEditor')
  const compiler = await import('vue/compiler-sfc')
  const before = valid === 'stale' ? emptyBadge.replace('<template>', '<template><h1>Компании</h1>') : valid ? emptyBadge : emptyBadge.replace('label="Клиент"', ':label="play_saved"')
  const chat = mountChat(before)
  const details = valid === 'extended'
    ? ', отображая её только когда play_saved непусто'
    : valid === 'mismatch'
      ? ', отображая её только когда play_wrong непусто'
      : valid === 'other' ? ', изменив и цвет' : ''
  const request = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({ message: 'Пустой результат.\nПредлагаю убрать пустую метку B24Badge до появления результата' + details + '.' }))
  try {
    await chat.setProps({
      initial: false,
      prepare: async (code: string, result: Parameters<typeof prepareChange>[2]) => prepareChange(compiler, code, result),
      onApply: (code: string) => chat.setProps({ code })
    } as any)
    const send = async (text: string) => {
      await chat.get('textarea').setValue(text)
      await chat.get('form').trigger('submit')
      await flushPromises()
    }
    await send('Проверь UX')
    expect(chat.props('code')).toBe(before)
    if (valid === 'stale') {
      const { renameHeading } = await import('../../playgrounds/repl/src/playEditor')
      await chat.setProps({ renameHeading: (code: string, command: string) => renameHeading(compiler, code, command) } as any)
      expect(chat.text()).toContain('компилятор')
      await send('Измени заголовок «Компании» на «Компании».')
      expect(chat.text()).toContain('уже содержит')
    }
    await send('Исправь')
    if (valid === 'stale') {
      expect(chat.text()).toContain('Уточните')
    } else if (valid === true || valid === 'extended') {
      expect(chat.props('code')).toContain('v-if="play_saved')
      expect(chat.text()).not.toContain('В #actions добавлены')
      await send('Верни как было')
    } else {
      expect(chat.text()).toContain('для ручной правки')
    }
    expect(chat.props('code')).toBe(before)
    expect(request).toHaveBeenCalledTimes(1)
  } finally {
    chat.unmount()
    request.mockRestore()
  }
})

it('renames a generated heading locally without discarding a manual note', async () => {
  const { renameHeading, prepareChange } = await import('../../playgrounds/repl/src/playEditor')
  const compiler = await import('vue/compiler-sfc')
  const before = '<template><h1>Компании</h1><B24Table /></template><!-- пометка -->'
  const chat = mountChat(before)
  const request = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('No provider'))
  try {
    await chat.setProps({
      initial: false,
      renameHeading: (code: string, command: string) => renameHeading(compiler, code, command),
      prepare: async (code: string, result: Parameters<typeof prepareChange>[2]) => prepareChange(compiler, code, result),
      onApply: (code: string) => chat.setProps({ code })
    } as any)
    const send = async (text: string) => {
      await chat.get('textarea').setValue(text)
      await chat.get('form').trigger('submit')
      await flushPromises()
    }
    await send('Измени только заголовок «Компании» на «Компании · Демо».')
    expect(chat.props('code')).toBe(before.replace('Компании', 'Компании · Демо'))
    await send('Верни как было')
    expect(chat.props('code')).toBe(before)
    expect(request).not.toHaveBeenCalled()
  } finally {
    chat.unmount()
    request.mockRestore()
  }
})

it.each([false, true])('uses the audited button label instead of an inferred index, duplicate=%s', async (duplicate) => {
  const { prepareChange } = await import('../../playgrounds/repl/src/playEditor')
  const compiler = await import('vue/compiler-sfc')
  const before = '<template><B24Modal><B24Button label="Открыть" /><template #body><B24Button label="Удалить" color="air-primary" @click="finish" /><B24Button label="' + (duplicate ? 'Удалить' : 'Отмена') + '" /></template></B24Modal></template><!-- вручную -->'
  const chat = mountChat(before)
  const request = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({ message: 'Предлагаю добавить aria-label="Удалить сделку Маяк" кнопке «Удалить», чтобы её доступное имя однозначно называло действие и объект, сохранив onclick и цвет.' }))
  try {
    await chat.setProps({
      initial: false,
      prepare: async (code: string, result: Parameters<typeof prepareChange>[2]) => prepareChange(compiler, code, result),
      onApply: (code: string) => chat.setProps({ code })
    } as any)
    const send = async (text: string) => {
      await chat.get('textarea').setValue(text)
      await chat.get('form').trigger('submit')
      await flushPromises()
    }
    await send('Проверь UX')
    expect(chat.props('code')).toBe(before)
    await send('Исправь')
    if (duplicate) {
      expect(chat.text()).toContain('для ручной правки')
      expect(chat.emitted('apply')).toBeUndefined()
    } else {
      expect(chat.props('code')).toBe(before.replace('label="Удалить"', 'aria-label="Удалить сделку Маяк" label="Удалить"'))
      await send('Верни как было')
    }
    expect(chat.props('code')).toBe(before)
    expect(request).toHaveBeenCalledOnce()
  } finally {
    chat.unmount()
    request.mockRestore()
  }
})

it.each(['полю B24Input, чтобы заполнить до первого появления B24Badge', 'полю B24Input, чтобы отличать его от кнопки поиска', 'кнопке с иконкой лупы'])('keeps the general edit path for an accessible name offered to %s', async (target) => {
  const chat = mountChat('<template><B24Input /><B24Button /></template>')
  const request = vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json({ message: 'Предлагаю добавить aria-label="Поиск" ' + target + '.' }))
    .mockRejectedValue(new Error('Stop after follow-up'))
  try {
    for (const text of ['Проверь UX', 'Исправь']) {
      await chat.get('textarea').setValue(text)
      await chat.get('form').trigger('submit')
      await flushPromises()
    }
    expect(request).toHaveBeenCalledTimes(2)
    expect(chat.emitted('apply')).toBeUndefined()
  } finally {
    chat.unmount()
    request.mockRestore()
  }
})

it('rejects deletion of the status badge in a follow-up even after retry', async () => {
  const chat = mountChat(emptyBadge)
  const request = vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json({ message: 'Предлагаю изменить показ результата после нажатия.' }))
    .mockImplementation(async () => Response.json({ message: 'Удалено', ops: [{ op: 'remove', component: 'B24Badge', index: 1 }] }))
  try {
    for (const text of ['Проверь UX', 'Исправь']) {
      await chat.get('textarea').setValue(text)
      await chat.get('form').trigger('submit')
      await flushPromises()
    }
    expect(request).toHaveBeenCalledTimes(3)
    expect(chat.emitted('apply')).toBeUndefined()
    expect(chat.props('code')).toBe(emptyBadge)
    expect(chat.text()).toContain('прямой запрос')
  } finally {
    chat.unmount()
    request.mockRestore()
  }
})

it('retains the generated result binding across parent and whole-file replacements', async () => {
  const { preserveBadgeResults } = await import('../../playgrounds/repl/src/playEditor')
  const compiler = await import('vue/compiler-sfc')
  const check = (after: string) => preserveBadgeResults(compiler, emptyBadge, after)
  expect(() => check('<template><B24Button /></template>')).toThrow()
  expect(() => check(emptyBadge.replace(':label="play_saved"', 'label="Готово"'))).toThrow()
  expect(() => check(emptyBadge.replace(':label="play_saved"', ':label="play_other"'))).toThrow()
  expect(() => check(emptyBadge.replace('Клиент', 'Партнёр'))).not.toThrow()
})

it.each(['Исправь', 'Удали метку результата'])('checks the final binding only for consent (%s)', async (command) => {
  const chat = mountChat(emptyBadge)
  const next = '<template><B24Button /></template>'
  const request = vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json({ message: 'Предлагаю изменить показ результата.' }))
    .mockImplementation(async () => Response.json({ message: 'Удалено', code: next }))
  const guard = vi.fn(() => {
    throw new Error('Отказ замены')
  })
  try {
    await chat.setProps({ initial: false, preserveResults: guard, prepare: async () => next } as any)
    for (const text of ['Проверь UX', command]) {
      await chat.get('textarea').setValue(text)
      await chat.get('form').trigger('submit')
      await flushPromises()
    }
    if (command === 'Исправь') {
      expect(guard).toHaveBeenCalledWith(emptyBadge, next)
      expect(chat.emitted('apply')).toBeUndefined()
    } else {
      expect(guard).not.toHaveBeenCalled()
      expect(chat.emitted('apply')).toBeUndefined()
      await chat.findAll('button').find(button => button.text() === 'Применить')!.trigger('click')
      await flushPromises()
      expect(chat.emitted('apply')).toEqual([[next]])
    }
  } finally {
    chat.unmount()
    request.mockRestore()
  }
})

it('scopes a companion edit to the named file and keeps it out of App.vue history', async () => {
  const chat = mountChat('main')
  const project = { 'App.vue': 'main', 'Box.vue': 'private source', 'other.ts': 'other private' }
  const commitCompanion = vi.fn()
  const api = vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json({ message: 'ok', changes: [{ component: 'B24Button', field: 'label', from: 'X', value: 'Y' }] }))
    .mockResolvedValueOnce(Response.json({ message: 'ok' }))
  const send = async (text: string) => {
    await chat.get('textarea').setValue(text)
    await chat.get('form').trigger('submit')
    await flushPromises()
  }
  try {
    await chat.setProps({ project, commitCompanion, prepare: async () => 'next' })
    await chat.setProps({ example: { summary: '', ideas: ['Уточнить'], tags: [] } })
    await chat.get('textarea').setValue('В Box.vue измени подпись')
    for (const name of ['Разобрать пример с AI', 'Уточнить']) {
      const button = chat.findAll('button').find(b => b.text() === name)!
      expect(button.element.disabled).toBe(true)
      await button.trigger('click')
    }
    await send('В data.ts измени подпись')
    await send('В ./Box.vue измени подпись')
    expect(api).not.toHaveBeenCalled()
    await send('Файлы проекта')
    expect(chat.text()).toContain('Box.vue')
    await send('В Missing.vue измени подпись')
    expect(api).not.toHaveBeenCalled()
    await send('В Box.vue измени подпись X на Y')
    const body = JSON.parse(String(api.mock.calls[0]![1]!.body))
    expect(body.code).toBe('private source')
    expect(JSON.stringify(body)).not.toContain('other private')
    expect(commitCompanion).not.toHaveBeenCalled()
    await send('Примени')
    expect(commitCompanion).toHaveBeenCalledWith(expect.objectContaining({ name: 'Box.vue', after: 'next' }), false)
    expect(chat.emitted('apply')).toBeUndefined()
    await send('Измени цвет кнопки')
    expect(String(api.mock.calls[1]![1]!.body)).not.toContain('Box.vue')
  } finally {
    chat.unmount()
  }
})

it('prepares a typed accessibility offer without running the model again', async () => {
  const before = '<template><B24Input v-model="query" /></template>'
  const after = before.replace(' v-model', ' aria-label="Поиск" v-model')
  const chat = mountChat(before)
  const api = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({
    message: 'У поля нет имени.', fix: { component: 'B24Input', index: 0, name: 'Поиск' }
  }))
  try {
    await chat.setProps({ proposeName: () => after, onApply: (code: string) => chat.setProps({ code }) } as any)
    for (const command of ['Проверь UX', 'Исправь']) {
      await chat.get('textarea').setValue(command)
      await chat.get('form').trigger('submit')
      await flushPromises()
      expect(chat.props('code')).toBe(command === 'Исправь' ? after : before)
    }
    expect(api).toHaveBeenCalledOnce()
  } finally {
    chat.unmount()
  }
})

it('retains geometry through a screenshot, audit, local correction and second audit', async () => {
  const code = '<template><B24Card><B24Input /></B24Card></template>'
  const bounds = { kind: 'B24Card', box: [100, 50, 800, 500] }
  const api = vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json({ message: 'Экран', code, bounds }))
    .mockResolvedValueOnce(Response.json({ message: 'Нет имени', fix: { component: 'B24Input', index: 0, name: 'Поиск' } }))
    .mockResolvedValueOnce(Response.json({ message: 'Проверено' }))
  vi.spyOn(measurement, 'measurePreview').mockResolvedValue({ width: 500, height: 500, overflow: false, rows: [], regions: [bounds] })
  const chat = mountChat('original')
  try {
    vi.stubGlobal('createImageBitmap', async () => ({ width: 50, height: 50, close: vi.fn() }))
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect: vi.fn(), drawImage: vi.fn() } as unknown as CanvasRenderingContext2D)
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,test')
    const after = code.replace('Input', 'Input aria-label="Поиск"')
    await chat.setProps({ vision: true, proposeName: () => after, onApply: (code: string) => chat.setProps({ code }) } as any)
    const file = chat.get('input[type=file]')
    Object.defineProperty(file.element, 'files', { value: [new File(['frame'], 'a.png', { type: 'image/png' })] })
    await file.trigger('change')
    await flushPromises()
    for (const command of ['Собери экран', 'Проверь UX', 'Исправь', 'Проверь UX']) {
      await chat.get('textarea').setValue(command)
      await chat.get('form').trigger('submit')
      await flushPromises()
    }
    expect(chat.props('code')).toBe(after)
    expect(chat.text()).toContain('История правок · 2')
    expect(chat.get('ol').text()).toContain('Исправь')
    expect(api).toHaveBeenCalledTimes(3)
    for (const call of api.mock.calls.slice(1)) {
      const body = JSON.parse(String(call[1]!.body))
      expect(body.prompt).toContain('10% / 5% / 80% / 50%')
      expect(body.image).toBeUndefined()
    }
  } finally {
    chat.unmount()
  }
})

it.each([
  ['Улучши доступность формы', true],
  ['В Box.vue исправь доступность формы', true],
  ['Замени aria-label у B24Input на «Имя»', false],
  ['В Box.vue задай доступное имя поля «Имя»', false],
  ['В Box.vue измени доступное имя поля на «Имя»', false]
] as const)('protects associated labels unless explicitly asked to rename them in %s', async (prompt, protect) => {
  const chat = mountChat('main')
  const prepare = vi.fn(async () => 'next')
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ message: 'ok', ops: [{ op: 'set', component: 'B24Input', attributes: { 'aria-label': 'aria-label="Имя"' } }] }))
  try {
    await chat.setProps({ project: { 'App.vue': 'main', 'Box.vue': 'another' }, commitCompanion: vi.fn(), prepare })
    await chat.get('textarea').setValue(prompt)
    await chat.get('form').trigger('submit')
    await flushPromises()
    expect(prepare.mock.calls[0]).toHaveLength(prompt.startsWith('В Box.vue') ? 6 : 5)
    expect(prepare.mock.calls[0]?.at(4)).toBe(protect)
  } finally {
    chat.unmount()
  }
})

it.each(['invalid', 'unchanged', 'conflict', 'large', 'twice', 'limit', 'wide'])('bounds companion repair and preserves manual changes (%s)', async (mode) => {
  const chat = mountChat('main')
  const project = { 'App.vue': 'main', 'Box.vue': 'original', 'data.ts': 'private value' }
  const commitCompanion = vi.fn()
  const api = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
    if (mode === 'limit') return new Response(null, { status: 429 })
    if (mode === 'wide') return Response.json({ code: 'replacement' })
    return Response.json({ ops: [{ op: 'set', component: 'B24Button' }] })
  })
  let attempts = 0
  const prepare = vi.fn(async () => {
    if (++attempts === 2 && mode !== 'twice') return 'corrected'
    if (mode === 'large') await chat.setProps({ project: { ...project, 'data.ts': 'x'.repeat(32001) } })
    if (mode === 'unchanged') throw new UnchangedEdit()
    if (mode === 'conflict') await chat.setProps({ project: { ...project, 'data.ts': 'manual' } })
    if (mode === 'unchanged') return prepareChange(compiler, '<template><B24Button label="X" /></template>', { changes: [{ component: 'B24Button', field: 'label', from: 'X', value: 'X' }] })
    throw new Error('private diagnostic')
  })
  try {
    await chat.setProps({ project, commitCompanion, prepare })
    const send = async (text: string) => {
      await chat.get('textarea').setValue(text)
      await chat.get('form').trigger('submit')
      await flushPromises()
    }
    await send('В Box.vue измени подпись')
    expect(commitCompanion).not.toHaveBeenCalled()
    const retry = ['invalid', 'twice'].includes(mode)
    expect(api).toHaveBeenCalledTimes(retry ? 2 : 1)
    if (retry) {
      const body = String(api.mock.calls[1]![1]!.body)
      expect(body).not.toMatch(/private|history|manual/)
      expect(JSON.parse(body).code).toBe('original')
      expect(JSON.parse(body).prompt).toContain('не прошла проверку')
      expect(prepare.mock.calls[1]?.at(-1)).toBe('Box.vue')
    }
    if (mode === 'large') expect(chat.text()).toContain('Файлы изменились')
    if (mode === 'unchanged') expect(chat.text()).toContain('не меняет файл')
    if (mode === 'invalid') {
      await send('Примени')
      expect(commitCompanion).toHaveBeenCalledWith(expect.objectContaining({ name: 'Box.vue', after: 'corrected' }), false)
    } else {
      expect(chat.text()).not.toContain('Подготовлена правка')
      expect(chat.get('textarea').element.value).toContain('В Box.vue')
    }
  } finally {
    chat.unmount()
  }
})

it.each(['both', 'incorrect', 'offline', 'external', 'nearby', 'mixed', 'named', 'stale', 'negative', 'unrelated', 'unsupported', 'trigger'])('checks action availability against the current template (%s)', async (mode) => {
  const { targets } = await import('../../playgrounds/repl/src/playTarget')
  const other = mode === 'incorrect' ? '' : `<B24Button @click="toast.add({ title: 'Другое' })" />`
  const before = `<script setup>const toast = useToast()</script>
<template>${other}<B24PromoModal title="Встреча" primary-label="Задачи" secondary-label="Позже" @primary="${mode === 'unsupported' ? 'save()' : 'toast.add({ title: \'Готово\' })'}"><B24Button label="Открыть" /></B24PromoModal></template>`
  const measure = vi.spyOn(measurement, 'measurePreview').mockReturnValue(undefined)
  const chat = mountChat(before)
  const incorrect = mode === 'incorrect' || mode === 'offline'
  const repairable = mode === 'both' || incorrect
  const provider = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(mode === 'offline'
    ? new Response(null, { status: 502 })
    : Response.json({
        message: mode === 'named' ? 'primary-label. Предлагаю перенести обе кнопки в #actions.' : mode === 'external' ? 'В форме две кнопки.' : incorrect ? 'В #actions кнопка закрывает окно автоматически.' : 'Не удалось разобрать пример: черновик пуст. Предоставьте разметку.'
      }))
  const send = async (value: string) => {
    await chat.get('textarea').setValue(value)
    await chat.get('form').trigger('submit')
    await flushPromises()
  }
  try {
    await chat.setProps({
      example: (await import('../../playgrounds/repl/src/playExample')).describeExample(compiler.parse(before)),
      choices: targets(compiler.parse(before)),
      prepare: async (code: string, edit: Parameters<typeof prepareChange>[2]) => prepareChange(compiler, code, edit),
      onApply: (code: string) => chat.setProps({ code })
    } as any)
    const questions: Record<string, string> = {
      incorrect: 'Проверь UX и API этого примера. Что увидит пользователь после открытия, сработают ли обе кнопки и уведомление? Предложи одну конкретную правку с сохранением подписей и обработчика.',
      external: 'Проверь UX формы. Сработают ли обе кнопки?',
      named: 'Проверь форму рядом с PromoModal. Работают ли «Сохранить» и «Отмена»?',
      nearby: 'Проверь обе кнопки формы рядом с PromoModal. Работают ли они?',
      mixed: 'Проверь обе кнопки окна. Сработают ли они и вернётся ли фокус по Escape?',
      trigger: 'Проверь контраст кнопки Открыть',
      unrelated: 'Проверь контраст',
      negative: 'Проверь обе кнопки без правок'
    }
    await send(questions[mode] ?? 'Проверь UX и API. Сработают ли обе кнопки окна и уведомление?')
    expect(chat.text()).not.toContain('Предоставьте разметку')
    expect(chat.text()).toContain(mode === 'named' ? 'primary-label.' : mode === 'external' ? 'В форме две кнопки.' : 'Проверка по шаблону')
    if (mode === 'offline') expect(chat.text()).toContain('Модель не ответила')
    expect(chat.emitted('apply')).toBeUndefined()
    if (mode === 'stale') await chat.setProps({ code: before + '<!-- ручная правка -->' })
    if (repairable) vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    await send('Исправь')
    if (repairable) {
      expect(chat.props('code')).toContain('#actions')
      expect(chat.props('code')).toContain('toast.add({ title: \'Готово\' }); close()')
      expect(chat.props('code')).toContain('label="Позже"')
    } else expect(chat.emitted('apply')).toBeUndefined()
    expect(provider).toHaveBeenCalledOnce()
    if (repairable) {
      expect(chat.text()).toContain('сохранится локальный вызов toast.add')
      expect(chat.text()).not.toContain('закрывает окно автоматически')
      expect(chat.text()).toContain('В окне «Встреча» нет кнопок «Задачи» и «Позже».')
      provider.mockResolvedValueOnce(Response.json({ message: 'OK' }))
      await send('Измени цвет кнопки')
      expect(provider).toHaveBeenCalledTimes(2)
      const { history } = JSON.parse(String(provider.mock.calls[1]![1]!.body))
      expect(history).toContain('Исправь')
      expect(history).not.toContain('В окне «Встреча»')
    }
  } finally {
    chat.unmount()
    if (repairable) {
      try {
        measure.mockClear()
        await vi.advanceTimersByTimeAsync(1200)
        expect(measure).not.toHaveBeenCalled()
      } finally {
        vi.useRealTimers()
      }
    }
  }
})

it.each(['success', 'conflict', 'failure', 'retry', 'secret', 'quoted', 'local', 'unchanged', 'utf8', 'js', 'stale batch', 'unknown', 'invalid', 'compile'])('keeps project edits together (%s)', async (mode) => {
  const { batchFiles } = await import('../../playgrounds/repl/src/playBatch')
  const chat = mountChat('main')
  let project = { 'App.vue': 'main', 'Box.vue': mode === 'utf8' ? 'Я'.repeat(10001) : mode === 'secret' ? 'const token = "secret"' : mode === 'quoted' ? '{"token":"example"}' : 'box', 'data.ts': 'unrelated' }
  const commitBatch = vi.fn(async (batch, undo, preview) => {
    const next = batchFiles(project, batch, undo)
    if (mode === 'compile') throw new Error('Ошибка компиляции')
    if (preview) return
    project = next as typeof project
    await chat.setProps({ project, code: project['App.vue'] })
  })
  const api = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ changes: [{ component: 'B24Button', field: 'label', from: 'X', value: 'Y' }] }))
  let attempts = 0
  const prepare = vi.fn(async (source: string) => {
    attempts++
    if (mode === 'unchanged') throw new UnchangedEdit()
    if (mode === 'conflict') await chat.setProps({ project: { ...project, 'data.ts': 'manual' } })
    if ((mode === 'failure' || (mode === 'retry' && attempts === 2)) && source === 'box') throw new Error('private diagnostic')
    return source + ' edited'
  })
  const send = async (value: string) => {
    await chat.get('textarea').setValue(value)
    await chat.get('form').trigger('submit')
    await flushPromises()
  }
  try {
    await chat.setProps({
      project, commitBatch, prepare, draftTags: code => [code],
      checkBatchSource: () => {
        if (mode === 'js') throw new Error('helper.js')
      }
    })
    const name = mode === 'invalid' ? '../Box.vue' : mode === 'unknown' ? 'Missing.vue' : 'Box.vue'
    await send('В App.vue измени первую подпись\nВ ' + name + ' измени вторую подпись' + (mode === 'local' ? ' локально, не отправляй модели' : ''))
    expect(chat.emitted('apply')).toBeUndefined()
    expect(project['App.vue']).toBe('main')
    if (['invalid', 'secret', 'quoted', 'local', 'utf8', 'js', 'unknown'].includes(mode)) {
      expect(api).not.toHaveBeenCalled()
      return
    }
    expect(api).toHaveBeenCalledTimes(['conflict', 'unchanged'].includes(mode) ? 1 : ['failure', 'retry'].includes(mode) ? 3 : 2)
    for (const [i, call] of api.mock.calls.entries()) {
      const body = String(call[1]!.body)
      expect(body).not.toMatch(/private diagnostic|unrelated|data.ts|history/)
      expect(body).not.toContain(i ? 'первую' : 'вторую')
      expect(JSON.parse(body).code).toBe(i ? 'box' : 'main')
      expect(JSON.parse(body).tags).toEqual([i ? 'box' : 'main'])
    }
    if (['failure', 'conflict', 'compile', 'unchanged'].includes(mode)) {
      expect(commitBatch.mock.calls.every(call => call[2])).toBe(true)
      expect(chat.text()).not.toContain('Проверьте замену')
      return
    }
    expect(commitBatch).toHaveBeenCalledTimes(1)
    expect(chat.text()).toContain('Box.vue')
    if (mode === 'stale batch') {
      project = { ...project, 'data.ts': 'manual' }
      await chat.setProps({ project })
      await send('Примени')
      expect(chat.text()).toContain('Ручные правки сохранены')
      expect(project).toEqual({ 'App.vue': 'main', 'Box.vue': 'box', 'data.ts': 'manual' })
      return
    }
    await send('Примени')
    expect(project).toEqual({ 'App.vue': 'main edited', 'Box.vue': 'box edited', 'data.ts': 'unrelated' })
    for (const label of ['Отменить', 'Повторить']) {
      await chat.findAll('button').find(button => button.text() === label)!.trigger('click')
      await flushPromises()
      await send('Примени')
      expect(project['Box.vue']).toBe(label === 'Отменить' ? 'box' : 'box edited')
      expect(project['App.vue']).toBe(label === 'Отменить' ? 'main' : 'main edited')
    }
  } finally {
    chat.unmount()
  }
})

it.each(['stop', 'exhausted'])('bounds all requests across the project (%s)', async (mode) => {
  const { prepareBatch } = await import('../../playgrounds/repl/src/playBatch')
  const files = { 'App.vue': 'main', 'Box.vue': 'box' }
  const plan = Object.keys(files).map(name => ({ name, query: 'измени текст' }))
  const controller = new AbortController()
  const request = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
    if (mode === 'stop' && request.mock.calls.length === 2) controller.abort()
    if (mode === 'exhausted' && request.mock.calls.length !== 2) return Response.json({ message: 'Нет изменений' })
    return Response.json({ ops: [{ op: 'set' }] })
  })
  const prepare = vi.fn(async () => 'next')
  await expect(prepareBatch(plan, files, controller.signal, () => true, prepare, vi.fn())).rejects.toThrow()
  expect(prepare).toHaveBeenCalledOnce()
  expect(request).toHaveBeenCalledTimes(mode === 'stop' ? 2 : 3)
  expect(files).toEqual({ 'App.vue': 'main', 'Box.vue': 'box' })
})

it('keeps local extraction out of chat requests and waits for approval', async () => {
  const { extractProject } = await import('../../playgrounds/repl/src/playExtract')
  const source = '<script setup>const rows = [{ name: "Local" }]</script><template><span>{{ rows[0].name }}</span></template>'
  const chat = mountChat(source)
  const api = vi.spyOn(globalThis, 'fetch')
  const commitBatch = vi.fn(async (batch, undo, preview) => {
    if (!preview) await chat.setProps({ code: batch.edits[0].after })
  })
  const send = async (value: string) => {
    await chat.get('textarea').setValue(value)
    await chat.get('form').trigger('submit')
    await flushPromises()
  }
  try {
    await chat.setProps({ planExtraction: task => extractProject(compiler, { 'App.vue': source }, task), commitBatch })
    await send('Вынеси экран и данные в отдельные файлы')
    expect(commitBatch).not.toHaveBeenCalled()
    await send('Вынеси экран в List.vue и данные rows в data.ts')
    expect(commitBatch).toHaveBeenCalledTimes(1)
    expect(commitBatch.mock.calls[0]![2]).toBe(true)
    expect(chat.props('code')).toBe(source)
    expect(chat.text()).toContain('Создать данные')
    await send('Примени')
    expect(chat.props('code')).toContain('./List.vue')
    expect(api).not.toHaveBeenCalled()
  } finally {
    chat.unmount()
  }
})

it.each(['Проверь отмену без отправки', 'Локально проверь отмену', 'Проверь локально отмену'])('does not send a private replay request as a general question %s', async (prompt) => {
  const request = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected request'))
  const chat = mountChat('<template><div /></template>')
  try {
    await chat.get('textarea').setValue(prompt)
    await chat.get('form').trigger('submit')
    await flushPromises()
    expect(request).not.toHaveBeenCalled()
    expect(chat.text()).toContain('Запрос не отправлен')
  } finally {
    chat.unmount()
  }
})
