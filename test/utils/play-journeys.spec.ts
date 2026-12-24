import { describe, expect, it } from 'vitest'
import { compileScript, parse } from 'vue/compiler-sfc'
import { additional, heldOut } from '../../tools/play-acceptance.mjs'
import { journeys } from '../../tools/play-air-journeys.mjs'
import { playRequest } from '../../docs/server/utils/playAssistant'

describe('Air acceptance controls', () => {
  it('keeps the eight baseline cases', () => {
    expect(journeys.map(item => item.id).sort()).toEqual(['chat', 'company', 'confirm', 'create', 'crm', 'filter', 'panel', 'task'])
  })

  it('keeps 20 distinct IDs and four reserved screens', () => {
    expect(heldOut).toHaveLength(4)
    expect(new Set([...journeys, ...additional, ...heldOut].map(item => item.id)).size).toBe(20)
    for (const item of [...additional, ...heldOut]) {
      expect(item.code).toContain(item.editLabel)
      expect(item.hidden).not.toMatch(/const|ref\(|<script/i)
    }
  })

  it.each([...journeys, ...additional, ...heldOut])('compiles the $id control and accepts its text prompt without sending it', (item) => {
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
