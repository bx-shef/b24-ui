import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BUDGETS, CATEGORIES, FLOOR, LIGHTHOUSE_VERSION, PAGES, medianOf, summarize, table, violations } from '../smoke/lighthouse-lib.mjs'

// Ночной замер Lighthouse (#193): логика медианы и бюджетов без браузера — test/smoke/lighthouse-lib.mjs.
const root = resolve(__dirname, '../..')

const lhr = (perf: number, a11y = 1, extra: Record<string, unknown> = {}) => ({
  categories: { 'performance': { score: perf }, 'accessibility': { score: a11y }, 'best-practices': { score: 1 }, 'seo': { score: 1 } },
  audits: {
    'largest-contentful-paint': { numericValue: 1000 + perf * 1000 },
    'total-blocking-time': { numericValue: 200 },
    'cumulative-layout-shift': { numericValue: 0.01 },
    'total-byte-weight': { numericValue: 2e6 }
  },
  ...extra
})

describe('lighthouse: медиана', () => {
  it('берёт медиану по каждой категории и прогон, ближайший к медиане performance', () => {
    const m = medianOf([summarize(lhr(0.5)), summarize(lhr(0.9)), summarize(lhr(0.7))])
    expect(m.scores.performance).toBe(70)
    expect(m.index).toBe(2)
    expect(m.lcp).toBe(1700)
    expect(m.ok).toBe(3)
  })

  it('прогоны с ошибкой Lighthouse не входят в медиану', () => {
    const m = medianOf([summarize(lhr(0.2, 1, { runtimeError: { code: 'NO_FCP' } })), summarize(lhr(0.8)), summarize(lhr(0.6))])
    expect(m.ok).toBe(2)
    expect(m.scores.performance).toBe(70)
    expect(m.index).not.toBe(0)
  })

  it('ни одного удачного прогона — прочерки и нарушение бюджета', () => {
    const m = medianOf([summarize({ runtimeError: { code: 'NO_REPORT' } })])
    expect(m.ok).toBe(0)
    expect(violations('ui', '/', 'mobile', m)).toHaveLength(1)
    expect(table([{ site: 'ui', path: '/', mode: 'mobile', m }])).toContain('| — |')
  })
})

describe('lighthouse: бюджеты', () => {
  const ok = medianOf([summarize(lhr(1))])

  it('бюджеты только у b24-ui, у SDK и Icons — отчёт без падения', () => {
    expect(Object.keys(BUDGETS)).toEqual(['ui'])
    expect(violations('sdk', '/', 'mobile', medianOf([summarize(lhr(0.01, 0.1))]))).toEqual([])
    expect(violations('icons', '/', 'desktop', medianOf([summarize(lhr(0.01, 0.1))]))).toEqual([])
  })

  it('каждая страница ui в бюджете — обе формы, performance задан', () => {
    for (const path of PAGES.ui.paths) {
      for (const mode of ['mobile', 'desktop']) {
        expect(BUDGETS.ui[path]?.[mode]?.performance, `${path} ${mode}`).toBeGreaterThan(0)
        expect(violations('ui', path, mode, ok)).toEqual([])
      }
    }
  })

  it('accessibility, best-practices, seo не ослаблены ни на одной странице (Table 85 убран, #193)', () => {
    for (const [path, modes] of Object.entries(BUDGETS.ui)) {
      for (const [mode, want] of Object.entries(modes as Record<string, Record<string, number>>)) {
        expect(Object.keys(want), `${path} ${mode}`).toEqual(['performance'])
      }
    }
    const m = medianOf([summarize(lhr(1, 0.89))])
    expect(violations('ui', '/docs/components/table/', 'mobile', m)).toEqual(['/docs/components/table/ mobile: accessibility 89 < 90'])
  })

  it('performance ниже бюджета — нарушение', () => {
    const min = BUDGETS.ui['/'].mobile.performance
    const m = medianOf([summarize(lhr((min - 1) / 100))])
    expect(violations('ui', '/', 'mobile', m)).toEqual([`/ mobile: performance ${min - 1} < ${min}`])
  })

  it.each(['accessibility', 'best-practices', 'seo'])('%s ниже 90 — нарушение', (c) => {
    expect(FLOOR[c]).toBe(90)
    const m = medianOf([summarize(lhr(1))])
    m.scores[c] = 89
    expect(violations('ui', '/docs/components/button/', 'desktop', m)).toEqual([`/docs/components/button/ desktop: ${c} 89 < 90`])
  })

  it('четыре категории замера', () => {
    expect(CATEGORIES).toEqual(['performance', 'accessibility', 'best-practices', 'seo'])
  })
})

describe('lighthouse: ночной прогон', () => {
  const wf = readFileSync(resolve(root, '.github/workflows/site-contract.yml'), 'utf-8')

  it('ставит Lighthouse закреплённой версией из скрипта', () => {
    expect(LIGHTHOUSE_VERSION).toMatch(/^\d+\.\d+\.\d+$/)
    expect(wf).toContain('lighthouse-lib.mjs')
    expect(wf).toContain('node test/smoke/lighthouse.mjs')
  })

  it('Lighthouse — не зависимость пакета', () => {
    const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf-8'))
    expect(pkg.dependencies?.lighthouse).toBeUndefined()
    expect(pkg.devDependencies?.lighthouse).toBeUndefined()
  })
})
