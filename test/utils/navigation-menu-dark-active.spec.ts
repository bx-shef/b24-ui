import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it, expect } from 'vitest'
import theme from '../../src/runtime/theme/navigation-menu'

/**
 * #260: в тёмной теме текст активного пункта NavigationMenu — #4aa3ff на #1f3048 (5,06:1, WCAG AA).
 *
 * Первая правка (#267) задавала в тёмном контексте `--menu-item-color`, а тема активного пункта
 * красит текст классом `text-(--menu-item-color-active)`: tailwind-merge убирает у активного пункта
 * базовый `text-(--menu-item-color)`, и правило ничего не меняло — на сайте и в пакете 2.21.0 текст
 * остался #2a94ff (4,3:1). happy-dom не считает custom properties, снимок класса этого не видит,
 * поэтому сверяем, что тёмное правило задаёт ровно ту переменную, которую читает тема.
 */
const css = readFileSync(join(process.cwd(), 'src/runtime/air-design-tokens/components/navigation-menu.css'), 'utf-8')
  .replace(/\/\*[\s\S]*?\*\//g, '')

function ruleBody(selectorStart: string): string {
  const at = css.indexOf(selectorStart)
  expect(at, `правило «${selectorStart}» есть в navigation-menu.css`).toBeGreaterThanOrEqual(0)
  const open = css.indexOf('{', at)
  return css.slice(open + 1, css.indexOf('}', open))
}

function activeTextVariables(): string[] {
  const vars = new Set<string>()
  for (const variant of theme.compoundVariants as Array<{ active?: boolean, class?: { link?: string } }>) {
    if (variant.active !== true || typeof variant.class?.link !== 'string') continue
    for (const m of variant.class.link.matchAll(/(?:^|\s)text-\((--[\w-]+)\)/g)) vars.add(m[1]!)
  }
  return [...vars]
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

describe('NavigationMenu: активный пункт в тёмной теме (#260)', () => {
  const body = ruleBody('.dark .menu-item-horizontal-active:not(:hover)')

  it('тема красит текст активного пункта одной переменной', () => {
    expect(activeTextVariables()).toEqual(['--menu-item-color-active'])
  })

  it('тёмное правило задаёт переменную, которую читает тема', () => {
    for (const name of activeTextVariables()) {
      expect(body).toMatch(new RegExp(`${name}\\s*:\\s*#4aa3ff`, 'i'))
    }
  })

  it('правило покрывает и вертикальный активный пункт', () => {
    const start = css.indexOf('.dark .menu-item-horizontal-active:not(:hover)')
    const selector = css.slice(start, css.indexOf('{', start))
    expect(selector).toContain('.dark .menu-item-vertical-active')
  })

  it('#4aa3ff на #1f3048 — не ниже 4,5:1', () => {
    expect(contrast('#4aa3ff', '#1f3048')).toBeGreaterThanOrEqual(4.5)
    expect(contrast('#2a94ff', '#1f3048')).toBeLessThan(4.5)
  })
})
