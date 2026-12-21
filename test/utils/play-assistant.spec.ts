import { describe, expect, it } from 'vitest'
import { compileTemplate, parse } from 'vue/compiler-sfc'
import { playInstructions, playRequest, renderPlayAnswer } from '../../docs/server/utils/playAssistant'
import { describeExample } from '../../playgrounds/repl/src/playExample'

describe('Play', () => {
  const render = (items: unknown[]) => renderPlayAnswer(JSON.stringify({ message: 'Готово', items })).code!

  it('summarizes the linked template using static attributes only', () => {
    const example = describeExample(parse(`<template>
      <!-- <B24Form /> -->
      <B24PromoModal title="Звонок завершён"><B24Button label="Показать" /></B24PromoModal>
    </template>`))
    expect(example?.summary).toContain('В примере промоокно «Звонок завершён» и кнопка «Показать».')
    expect(example?.ideas.length).toBeGreaterThan(1)
    expect(describeExample(parse('<template><Modal /><b24-button :label="secret" /></template>'))?.summary).toBe('В примере кнопка.')
    expect(describeExample(parse('<script setup>const a = 1</script>'))).toBeUndefined()
  })

  it('compiles Vue and treats model output as literal text', () => {
    const label = '"><script>alert(1)</script>{{ fetch(1) }}'
    const code = render([{ type: 'card', items: [{ type: 'button', label, color: label }, { type: 'text', label }] }])
    expect(code).not.toContain('<script>')
    expect(code).not.toContain('{{')
    const { descriptor, errors } = parse(code)
    expect(errors).toEqual([])
    const compiled = compileTemplate({ id: 'test', filename: 'App.vue', source: descriptor.template!.content })
    expect(compiled.errors).toEqual([])
    expect(compiled.code).not.toContain('_ctx.fetch')
    expect(compiled.code).toContain('B24Button')
  })

  it('uses the built-in cornflower animation for promotional dialogs', () => {
    const code = render([{ type: 'promo', label: 'Посмотреть анимацию василька', title: 'Звонок завершён' }])
    expect(code).toContain('<B24PromoModal title="Звонок завершён"')
    expect(code).toContain('<B24Button label="Посмотреть анимацию василька"')
    expect(code).not.toContain('<script')
  })

  it.each([true, false])('renders the confirmation prompt example with working close bindings, frame=%s', (frame) => {
    const example = playInstructions.split('\n').find(line => line.startsWith('{"message":') && line.includes('"type":"modal"'))!
    const code = renderPlayAnswer(example, false, new Map(), '', [], frame, true).code!
    expect(code).toContain('const open1 = ref(' + frame + ')')
    expect(code).toContain('>Документы</h2>')
    expect(code).toContain('<B24Modal v-model:open="open1" title="Архивировать?">')
    expect(code).toContain('<B24Button label="Показать" />')
    expect(code.match(/@click="open1 = false"/g)).toHaveLength(2)
    const { descriptor } = parse(code)
    expect(compileTemplate({ source: descriptor.template!.content, filename: 'App.vue', id: 'check' }).errors).toEqual([])
  })

  it('counts modal nodes independently of Vue slot indentation', () => {
    let item: unknown = { type: 'text', label: 'OK' }
    for (let i = 0; i < 7; i++) item = { type: 'modal', label: 'Open', items: [item] }
    expect(render([item])).toContain('open7')
    expect(() => render([{ type: 'card', items: [item] }])).toThrow()
  })

  it('checks screenshot dimensions before sending to the model', () => {
    const jpeg = (width: string) => 'data:image/jpeg;base64,' + Buffer.from(`ffd8ffc0000b080001${width}01011100ffda0008010100003f0000ffd9`, 'hex').toString('base64')
    const input = { code: '', prompt: 'test' }
    expect(playRequest({ ...input, image: jpeg('0640') })).toBeDefined()
    expect(playRequest({ ...input, image: jpeg('0641') })).toBeUndefined()
  })

  it('rejects unexpected nodes, large trees, invalid attachments and oversized context', () => {
    expect(() => render([{ type: 'iframe' }])).toThrow()
    expect(() => render(Array.from({ length: 81 }, () => ({ type: 'button' })))).toThrow()
    for (const fields of [{ image: 'data:image/jpeg;base64,foo' }, { prompt: ' ' }, { code: 'x'.repeat(20001) }, { history: [] }]) {
      expect(playRequest({ prompt: 'test', code: '', ...fields })).toBeUndefined()
    }
  })
})
