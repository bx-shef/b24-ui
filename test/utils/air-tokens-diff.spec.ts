import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, it, expect, beforeAll } from 'vitest'
import {
  applyDiff,
  diffTokens,
  formatReport,
  hasDrift,
  INTENTIONAL,
  normalizeValue,
  parseRules
} from '../../scripts/lib/air-tokens.mjs'

/**
 * Air-токены сверены с живым Битрикс24 (#228).
 *
 * Фикстура `__fixtures__/air-design-tokens.min.css` — сжатая (одна строка)
 * выборка настоящего `air-design-tokens.css` портала: по несколько токенов
 * каждого контекста, в том числе те, что при сверке были новыми или
 * разошлись. Сверка выборки с нашими файлами должна быть чистой: правка
 * нашего значения или пропажа перенесённого токена делает спеку красной.
 * Весь файл портала сверяет `node scripts/air-tokens-diff.mjs`.
 */
const repoRoot = process.cwd()
const tokensDir = join(repoRoot, 'src', 'runtime', 'air-design-tokens')

let portal = ''
const files: Record<string, string> = {}
let names = new Set<string>()

beforeAll(async () => {
  portal = await readFile(join(repoRoot, 'test', 'utils', '__fixtures__', 'air-design-tokens.min.css'), 'utf8')
  for (const name of await readdir(tokensDir)) {
    if (name.endsWith('.css')) files[name] = await readFile(join(tokensDir, name), 'utf8')
  }
  names = new Set(parseRules(portal).flatMap(r => [...r.decls.keys()]))
  // выборка не пустая и разобрана: без этого «нет расхождений» ничего не значит
  expect(names.size).toBeGreaterThan(15)
})

const only = (n: string) => names.has(n)

describe('air-tokens: наши файлы сходятся с порталом', () => {
  it('на выборке портала нет ни новых, ни изменённых токенов', () => {
    const result = diffTokens(portal, files, { only })
    expect(formatReport(result).split('\n').filter(l => /^[+~≈]/.test(l))).toEqual([])
    expect(hasDrift(result)).toBe(false)
  })

  it('намеренные расхождения видны отдельно и не считаются дрейфом', () => {
    const result = diffTokens(portal, files, { only })
    const kept = Object.entries(result)
      .filter(([k]) => k !== 'unknownSelectors')
      .flatMap(([ctx, d]: [string, any]) => d.kept.map((e: { name: string }) => `${ctx}:${e.name}`))
    expect(kept).toEqual(['light:--ui-design-filled-copilot-stroke-weight', 'edge-dark:--ui-color-design-outline-na-stroke'])
    for (const key of kept) expect(INTENTIONAL.has(key)).toBe(true)
  })

  it('краснеет, если наше значение разошлось с порталом', () => {
    const broken = { ...files }
    broken['003_b24_context_light.css'] = broken['003_b24_context_light.css']!.replace('--ui-color-bg-content-secondary: #f6fafb', '--ui-color-bg-content-secondary: #fbfbfb')
    expect(broken['003_b24_context_light.css']).not.toBe(files['003_b24_context_light.css'])
    const result = diffTokens(portal, broken, { only })
    expect(hasDrift(result)).toBe(true)
    expect(result.light.changed.map(e => e.name)).toEqual(['--ui-color-bg-content-secondary'])
  })

  it('краснеет на изменении, видном только через var(): ссылка та же, цель другая', () => {
    const broken = { ...files }
    broken['003_b24_context_light.css'] = broken['003_b24_context_light.css']!.replace('--ui-color-accent-main-primary-alt-2: #58b1ff', '--ui-color-accent-main-primary-alt-2: #7ab7ff')
    const result = diffTokens(portal, broken, { only })
    const changed = result.light.changed
    expect(changed.find(e => e.name === '--ui-color-accent-main-primary-alt-2')?.derived).toBe(false)
    expect(changed.find(e => e.name === '--ui-color-design-tinted-a1-bg')?.derived).toBe(true)
  })

  it('краснеет, если перенесённого токена нет (в том числе у инструментов)', () => {
    const broken = { ...files }
    broken['006_b24_context_edge-dark.css'] = broken['006_b24_context_edge-dark.css']!.replace(/--ui-color-blue-57:[^;]*;/, '')
    broken['009_b24_tools.css'] = broken['009_b24_tools.css']!.replace(/--ui-topbar-bg-blur:[^;]*;/, '')
    const result = diffTokens(portal, broken, { only })
    expect(result['edge-dark'].added.map(e => e.name)).toEqual(['--ui-color-blue-57'])
    expect((result.tools.added as { name: string }[]).map(e => e.name)).toEqual(['--ui-topbar-bg-blur'])
  })

  it('старые имена совместимости остаются (у портала их нет)', () => {
    // `--ui-bg-blur-vibrant` портал переименовал в `--ui-color-bg-blur-vibrant`
    for (const f of ['003_b24_context_light.css', '004_b24_context_dark.css', '005_b24_context_edge-light.css', '006_b24_context_edge-dark.css']) {
      expect(files[f]).toContain('--ui-bg-blur-vibrant:')
      expect(files[f]).toContain('--ui-color-bg-blur-vibrant:')
    }
    expect(files['001_b24_global.css']).toContain('--ui-color-palette-blue-50:')
  })
})

describe('air-tokens: разбор и перенос', () => {
  it('сжатый и обычный CSS разбираются одинаково, @layer раскрывается', () => {
    const min = ':root,.--ui-context-content-light{--a:#FFF;--b:var(--a)}@layer theme{.x{--c:url(data:a;b)}}'
    const pretty = `/* c */\n:root, .--ui-context-content-light {\n  --a: #fff;\n  --b: var(--a);\n}\n@layer theme {\n  .x {\n    --c: url(data:a;b);\n  }\n}`
    const view = (css: string) => parseRules(css).map(r => [r.selector, [...r.decls].map(([k, v]) => [k, normalizeValue(v)])])
    expect(view(min)).toEqual(view(pretty))
    expect(view(min)[1]).toEqual(['.x', [['--c', 'url(data:a;b)']]])
  })

  it('значения сравниваются без учёта регистра, краткого hex, пробелов и 0/0px', () => {
    expect(normalizeValue('#FFF')).toBe(normalizeValue('#ffffff'))
    expect(normalizeValue('#0000')).toBe(normalizeValue('#00000000'))
    expect(normalizeValue('color-mix(in srgb,a 100%,b 3%)')).toBe(normalizeValue('color-mix(in srgb, a 100%, b 3%)'))
    expect(normalizeValue('0')).toBe(normalizeValue('0px'))
    expect(normalizeValue('#333')).not.toBe(normalizeValue('#1d1e1f'))
  })

  it('--write: новые дописываются в контекст, значения выравниваются, --inner и намеренные не трогаются', () => {
    const ours = {
      '003_b24_context_light.css': '@layer theme {\n  .light.--inner {\n    --ui-color-bg-content-secondary: #111;\n  }\n\n  :root, :host, .light, .base-mode {\n    --ui-color-bg-content-secondary: #fbfbfb;\n    /* fix 0px */\n    --ui-design-filled-copilot-stroke-weight: 1px\n  }\n}\n',
      '009_b24_tools.css': '@layer theme {\n  .--ui-reset-bg-blur {\n    --ui-bg-blur-content: none\n  }\n}\n'
    }
    const src = ':root,.--ui-context-content-light{--ui-color-bg-content-secondary:#F6FAFB;--ui-color-new:#ABCDEF;--ui-design-filled-copilot-stroke-weight:0px}.--ui-reset-bg-blur{--ui-bg-blur-content:none;--ui-topbar-bg-blur:none}'
    const written = applyDiff(diffTokens(src, ours), ours)
    const light = written['003_b24_context_light.css']!
    expect(light).toContain('.light.--inner {\n    --ui-color-bg-content-secondary: #111;')
    expect(light).toContain('--ui-color-bg-content-secondary: #f6fafb;')
    expect(light).toContain('--ui-design-filled-copilot-stroke-weight: 1px;')
    expect(light).toMatch(/--ui-color-new: #abcdef\n {2}\}\n\}\n$/)
    expect(written['009_b24_tools.css']).toContain('--ui-bg-blur-content: none;\n\n    /* air-design-tokens портала Битрикс24 (#228) */\n    --ui-topbar-bg-blur: none\n  }')
    // повторная сверка после переноса — чистая
    const again = { ...ours, ...written }
    expect(hasDrift(diffTokens(src, again))).toBe(false)
  })
})
