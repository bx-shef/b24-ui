import { describe, expect, it } from 'vitest'
import { compileTemplate, parse } from 'vue/compiler-sfc'
import { playRequest, renderPlayAnswer } from '../../docs/server/utils/playAssistant'

describe('Play', () => {
  const render = (items: unknown[]) => renderPlayAnswer(JSON.stringify({ message: 'Готово', items })).code!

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

  it('rejects unexpected nodes, large trees, invalid attachments and oversized context', () => {
    expect(() => render([{ type: 'iframe' }])).toThrow()
    expect(() => render(Array.from({ length: 81 }, () => ({ type: 'button' })))).toThrow()
    for (const fields of [{ image: 'data:image/jpeg;base64,foo' }, { prompt: ' ' }, { code: 'x'.repeat(20001) }, { history: [] }]) {
      expect(playRequest({ prompt: 'test', code: '', ...fields })).toBeUndefined()
    }
  })
})
