import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { isColorModeApplied } from '../../src/runtime/utils/color-mode'

/**
 * useColorMode пропускает перезапись класса, когда она ничего не меняет (bx-shef/b24-ui#193):
 * каждая перезапись VueUse с disableTransition пересчитывает стили всей страницы.
 * Пропуск — ровно тогда, когда VueUse не изменил бы ни одного класса.
 */
const modes = ['auto', 'light', 'edge-dark', 'edge-light', 'dark']
const html = (cls: string) => {
  const el = document.createElement('html')
  el.className = cls
  return el
}

describe('isColorModeApplied (#193)', () => {
  it('класс режима уже стоит, других режимов нет — пропуск', () => {
    expect(isColorModeApplied(html('dark'), 'dark', modes)).toBe(true)
    expect(isColorModeApplied(html('light some-other'), 'light', modes)).toBe(true)
  })

  it('класса режима нет — перезапись', () => {
    expect(isColorModeApplied(html(''), 'dark', modes)).toBe(false)
    expect(isColorModeApplied(html('light'), 'dark', modes)).toBe(false)
  })

  it('рядом класс другого режима — перезапись (его надо снять)', () => {
    expect(isColorModeApplied(html('dark light'), 'dark', modes)).toBe(false)
    expect(isColorModeApplied(html('edge-dark dark'), 'edge-dark', modes)).toBe(false)
  })

  it('режим из нескольких классов — нужны все', () => {
    expect(isColorModeApplied(html('dark'), 'dark contrast', [...modes, 'dark contrast'])).toBe(false)
    expect(isColorModeApplied(html('dark contrast'), 'dark contrast', [...modes, 'dark contrast'])).toBe(true)
  })

  it('нет элемента — перезапись', () => {
    expect(isColorModeApplied(null, 'dark', modes)).toBe(false)
  })

  it('useColorMode отдаёт VueUse onChanged с этой проверкой', () => {
    const src = readFileSync(resolve(__dirname, '../../src/runtime/composables/color-mode/useColorMode.ts'), 'utf8')
    expect(src).toMatch(/onChanged:\s*\(mode, defaultHandler\)\s*=>\s*\{[\s\S]*?isColorModeApplied\(document\.documentElement[\s\S]*?defaultHandler\(mode\)/)
  })
})
