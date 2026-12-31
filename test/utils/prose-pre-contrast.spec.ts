import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import theme from '../../src/runtime/theme/prose/pre'

/**
 * #303: код без подсветки в ProsePre (ответ чата сайта, ```text) читался как #cfe780 на #fcfcfd — 1,33:1.
 * Цвет текста блока был задан палитрой (`text-green-350`), а фон — токеном темы. Подсветка shiki красит
 * токены сама и прятала дефект на страницах документации; в чате сайта стиль подсветки вырезан.
 * Теперь и текст, и фон — токены темы: проверяем контраст в каждом контексте.
 */
const tokens = (file: string) => readFileSync(join(process.cwd(), 'src/runtime/air-design-tokens', file), 'utf-8')

function token(css: string, name: string): string {
  const value = css.match(new RegExp(`${name}:\\s*(#[0-9a-f]{3,6})\\s*;`, 'i'))?.[1]
  expect(value, `${name} задан`).toBeTruthy()
  return value!.length === 4 ? `#${[...value!.slice(1)].map(c => c + c).join('')}` : value!
}

function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!
  }
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (l1! + 0.05) / (l2! + 0.05)
}

const base = theme.slots.base

describe('ProsePre: текст без подсветки читается (#303)', () => {
  it('цвет текста и фона — токены темы, не палитра', () => {
    expect(base).toContain('text-(--ui-color-base-1)')
    expect(base).toContain('bg-(--ui-color-g-plastic-greish-bg)')
    expect(base).not.toMatch(/(?:^|\s)text-(?:green|red|blue|yellow|gray|grey)-\d+/)
  })

  it.each([
    ['светлая', '003_b24_context_light.css'],
    ['тёмная', '004_b24_context_dark.css'],
    ['edge-dark', '006_b24_context_edge-dark.css']
  ])('%s тема: не меньше 4,5:1', (_name, file) => {
    const css = tokens(file)
    const ratio = contrast(token(css, '--ui-color-base-1'), token(css, '--ui-color-g-plastic-greish-bg'))
    expect(ratio).toBeGreaterThanOrEqual(4.5)
  })

  it('прежний цвет на светлом фоне проверка бы не пропустила', () => {
    expect(contrast('#cfe780', token(tokens('003_b24_context_light.css'), '--ui-color-g-plastic-greish-bg'))).toBeLessThan(4.5)
  })
})
