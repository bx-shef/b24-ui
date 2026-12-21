import { describe, expect, it } from 'vitest'
import { compileScript, parse } from 'vue/compiler-sfc'
import { journeys } from '../../tools/play-air-journeys.mjs'
import { playRequest } from '../../docs/server/utils/playAssistant'

describe('Air acceptance controls', () => {
  it('keeps eight independent cases including the holdout', () => {
    expect(journeys.map(item => item.id).sort()).toEqual(['chat', 'company', 'confirm', 'create', 'crm', 'filter', 'panel', 'task'])
  })

  it.each(journeys)('compiles the $id control and accepts its text prompt without sending it', (item) => {
    const source = item.code
    const { descriptor, errors } = parse(source)
    expect(errors).toEqual([])
    const compiled = compileScript(descriptor, { id: item.id, inlineTemplate: true })
    expect(compiled.content).toContain('B24')
    expect(source).not.toMatch(/https?:|\bfetch\b|\bwindow\b|\blocalStorage\b/)
    expect(source).toContain(item.title)
    expect(playRequest({ code: '<template />', initial: true, prompt: item.prompt })).toMatchObject({ initial: true, prompt: item.prompt })
  })
})
