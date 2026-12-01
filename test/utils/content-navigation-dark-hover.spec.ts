import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import theme from '../../src/theme/content/content-navigation'

/**
 * ContentNavigation: наведение на пункт в тёмной теме (bx-shef/b24-ui#189).
 * Было `dark:hover:before:bg-(--ui-color-base-black-fixed)` — сплошной чёрный под
 * пунктом на тёмной колонке (#1f1f1f…#262626), контраст около 1,3:1 к фону и темнее
 * его: наведение почти не видно. Стало — токен air `--ui-color-design-plain-na-focused-bg`
 * (наведение горизонтального меню; в dark — #383838, светлее фона).
 */
const tokens = (file: string) => readFileSync(resolve(__dirname, '../../src/runtime/air-design-tokens', file), 'utf8')

const hoverClasses = () => theme.compoundVariants
  .map(v => (v.class as { link?: string }).link || '')
  .filter(link => link.includes('hover:before:bg-'))

describe('ContentNavigation: наведение в тёмной теме', () => {
  it('pill: наведение в dark — токен plain-na-focused, не сплошной чёрный', () => {
    const links = hoverClasses()
    expect(links.length).toBeGreaterThanOrEqual(2)
    for (const link of links) {
      expect(link).toContain('dark:hover:before:bg-(--ui-color-design-plain-na-focused-bg)')
      expect(link).not.toMatch(/dark:hover:before:bg-\(--ui-color-base-black-fixed\)(?!\/)/)
    }
  })

  it('токен в dark светлее фона колонки (иначе наведение снова пропадёт)', () => {
    const dark = tokens('004_b24_context_dark.css')
    const value = (name: string) => dark.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]?.trim()
    expect(value('--ui-color-design-plain-na-focused-bg')).toBe('var(--ui-color-divider-accent)')
    const hex = value('--ui-color-divider-accent')!
    const bg = value('--ui-color-bg-content-secondary')!
    const lum = (h: string) => Number.parseInt(h.slice(1, 3), 16)
    expect(lum(hex)).toBeGreaterThan(lum(bg))
  })
})
