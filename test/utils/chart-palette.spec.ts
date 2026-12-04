import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

/**
 * The default palette of `B24Chart` (bx-shef/b24-ui#256): `colors` is optional, and without it
 * the series take `--b24ui-chart-1` … `--b24ui-chart-6`. The palette follows the theme only while
 * each step points at an air token that has a value in every color-mode context — a hex here
 * would stay the same in dark.
 */
const root = resolve(__dirname, '../..')
const read = (path: string) => readFileSync(resolve(root, path), 'utf8')

const CONTEXTS = ['light', 'dark', 'edge-light', 'edge-dark'] as const
const FILES: Record<typeof CONTEXTS[number], string> = {
  'light': '003_b24_context_light.css',
  'dark': '004_b24_context_dark.css',
  'edge-light': '005_b24_context_edge-light.css',
  'edge-dark': '006_b24_context_edge-dark.css'
}

function palette(): Map<number, string> {
  const css = read('src/runtime/index.css')
  const steps = new Map<number, string>()
  for (const [, step, value] of css.matchAll(/--b24ui-chart-(\d+):\s*([^\s;][^;]*);/g)) {
    steps.set(Number(step), value!.trim())
  }
  return steps
}

describe('B24Chart default palette (#256)', () => {
  it('has six steps, each an air token', () => {
    const steps = palette()

    expect([...steps.keys()]).toEqual([1, 2, 3, 4, 5, 6])
    for (const value of steps.values()) {
      expect(value).toMatch(/^var\(--ui-color-[a-z0-9-]+\)$/)
    }
  })

  it.each(['', 'reduced/'])('every step has a value in light, dark, edge-light and edge-dark (%s)', (dir) => {
    for (const value of palette().values()) {
      const token = value.slice('var('.length, -1)
      for (const context of CONTEXTS) {
        expect(read(`src/runtime/air-design-tokens/${dir}${FILES[context]}`), `${token} in ${context}`).toMatch(new RegExp(`${token}:\\s*[^;]+;`))
      }
    }
  })
})
