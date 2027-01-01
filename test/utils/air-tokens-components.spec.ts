import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { compile } from 'tailwindcss'
import { buildReduced, REDUCED_DIR, TOKENS_DIR } from '../../scripts/air-tokens-components.mjs'
import { closure, namesIn, parseCss, prune, stringify, tokenGraph } from '../../scripts/lib/tokens-prune.mjs'
import { getTemplates, tokensEntry, TOKENS_TEMPLATE_FILENAME } from '../../src/templates'
import type { ModuleOptions } from '../../src/module'

/**
 * Опция модуля `tokens: 'components'` (#261): в блокирующем CSS — только
 * air-токены, которые читают компоненты и темы, и токены, на которые они
 * ссылаются. Набор собирает `scripts/air-tokens-components.mjs` в
 * `src/runtime/air-design-tokens/reduced/` (закоммичен).
 *
 * Что держит спека:
 *  - `reduced/` совпадает с тем, что скрипт собрал бы сейчас: тема начала
 *    читать новый токен — спека красная, пока набор не пересобран;
 *  - в сокращённом наборе нет «висящих» ссылок: каждый токен, который
 *    упоминают код `src/` или значения оставленных токенов, объявлен;
 *  - `'full'` (по умолчанию) даёт тот же CSS, что прямой импорт
 *    `air-design-tokens/index.css` до опции, байт в байт.
 *
 * Проверка самой проверки — мутации: выброшенный используемый токен и
 * замыкание без транзитивных зависимостей краснят `missing()`.
 */

const repoRoot = process.cwd()
const runtimeDir = resolve('src/runtime')
const TAILWIND_DIR = resolve('node_modules/tailwindcss')

const reduced = buildReduced(repoRoot)

/** Все объявления custom properties в наборе файлов. */
function declared(files: Iterable<string>): Set<string> {
  const out = new Set<string>()
  for (const css of files) {
    const { defined } = tokenGraph([parseCss(css)])
    for (const name of defined) out.add(name)
  }
  return out
}

/**
 * Токены, которые нужны, но в сокращённом наборе не объявлены: корни из `src/`
 * и всё, что упоминают значения объявленных в нём токенов, — если в полном
 * наборе такой токен есть.
 */
function missing(files: Iterable<string>): string[] {
  const list = [...files]
  const have = declared(list)
  const needed = new Set(reduced.roots)
  for (const css of list) {
    for (const name of namesIn(css)) needed.add(name)
  }
  return [...needed].filter(name => reduced.defined.has(name) && !have.has(name)).sort()
}

/** Файлы `reduced/` с диска — проверяется закоммиченный артефакт, а не то, что скрипт собрал бы. */
const onDisk = (file: string) => readFileSync(join(repoRoot, REDUCED_DIR, file), 'utf8')
const tokenFiles = () => readdirSync(join(repoRoot, REDUCED_DIR)).filter(file => file !== 'index.css').map(onDisk)

describe('reduced air tokens (`tokens: \'components\'`)', () => {
  it('matches what `scripts/air-tokens-components.mjs` builds now', () => {
    const onDisk = readdirSync(join(repoRoot, REDUCED_DIR)).map(file => `${REDUCED_DIR}/${file}`).sort()

    expect(onDisk, 'Файлы reduced/ разошлись с набором — запустите `node scripts/air-tokens-components.mjs`').toEqual([...reduced.files.keys()].sort())
    for (const [path, css] of reduced.files) {
      expect(readFileSync(join(repoRoot, path), 'utf8'), `${path} устарел — запустите \`node scripts/air-tokens-components.mjs\``).toBe(css)
    }
  })

  it('reads the sources before drawing conclusions from them', () => {
    // Пустой список корней прошёл бы всё ниже впустую. Сотни токенов читают
    // компоненты; несколько опорных — по имени.
    expect(reduced.roots.size).toBeGreaterThan(200)
    expect(reduced.keep.size).toBeGreaterThan(200)
    expect(reduced.keep.size).toBeLessThan(reduced.defined.size)
    for (const name of ['--ui-color-design-filled-bg', '--ui-color-base-1', '--air-theme-bg-color', '--ui-font-family-system']) {
      expect(reduced.keep.has(name), name).toBe(true)
    }
  })

  it('keeps every token the components and theme read, with its dependencies', () => {
    expect(missing(tokenFiles())).toEqual([])
  })

  it('keeps every context definition of a kept token (light, dark, edge)', () => {
    for (const file of ['003_b24_context_light.css', '004_b24_context_dark.css', '005_b24_context_edge-light.css', '006_b24_context_edge-dark.css']) {
      const full = tokenGraph([parseCss(readFileSync(join(repoRoot, TOKENS_DIR, file), 'utf8'))]).defined
      const kept = declared([onDisk(file)])
      const expected = [...full].filter(name => reduced.keep.has(name)).sort()

      expect([...kept].sort(), file).toEqual(expected)
    }
  })

  it('drops tokens no component reads (chat, left menu, bitrix-gpt)', () => {
    const kept = declared(tokenFiles())

    expect([...kept].filter(name => /^--ui-color-(?:chat|leftmenu)-|bitrix-gpt/.test(name))).toEqual([])
  })

  describe('mutations make the check red', () => {
    it('a used token dropped from the reduced files', () => {
      const name = '--ui-color-design-filled-bg'
      const mutated = tokenFiles().map(css => stringify(prune(parseCss(css), new Set([...reduced.keep].filter(n => n !== name)))))

      expect(missing(mutated)).toContain(name)
    })

    it('a closure that keeps the roots but not what they refer to', () => {
      const trees = readdirSync(join(repoRoot, TOKENS_DIR))
        .filter(file => /^0\d\d_/.test(file))
        .map(file => parseCss(readFileSync(join(repoRoot, TOKENS_DIR, file), 'utf8')))
      const { defined, deps } = tokenGraph(trees)
      const shallow = new Set([...reduced.roots].filter(name => defined.has(name)))
      const mutated = trees.map(tree => stringify(prune(tree, shallow)))

      // `--ui-color-design-filled-bg` → `--ui-color-accent-main-primary` и дальше
      expect(closure(defined, deps, shallow).size).toBeGreaterThan(shallow.size)
      expect(missing(mutated).length).toBeGreaterThan(0)
    })
  })
})

describe('`#build/b24ui-tokens.css`', () => {
  const contents = async (tokens?: ModuleOptions['tokens']) => {
    const template = getTemplates({ tokens } as ModuleOptions, undefined, undefined, { runtimeDir }).find(t => t.filename === TOKENS_TEMPLATE_FILENAME)
    return template!.getContents!({} as any) as string
  }

  it('imports the full set by default and with `\'full\'`', async () => {
    const full = `@import ${JSON.stringify(join(runtimeDir, 'air-design-tokens/index.css'))};\n`

    expect(await contents()).toBe(full)
    expect(await contents('full')).toBe(full)
    expect(tokensEntry(undefined)).toBe('air-design-tokens/index.css')
  })

  it('imports the reduced set with `\'components\'`', async () => {
    expect(await contents('components')).toBe(`@import ${JSON.stringify(join(runtimeDir, 'air-design-tokens/reduced/index.css'))};\n`)
  })

  it('is what the library stylesheet imports the tokens through, in the place of the direct import', () => {
    const index = readFileSync(join(runtimeDir, 'sources.css'), 'utf8')

    expect(index).toContain('@import \'./air-design-tokens/tw-style/index.css\';\n@import \'#build/b24ui-tokens.css\';\n')
    expect(index).not.toContain('./air-design-tokens/index.css')
  })
})

/**
 * Компилирует `runtime/index.css` настоящим Tailwind: `#build/b24ui-tokens.css`
 * подставляется содержимым шаблона, `#build/b24ui.css` — пустым (он одинаков
 * в обоих режимах).
 */
async function compileLibrary(tokensImport: string, candidates: string[] = [], snippet?: string) {
  const loadStylesheet = async (id: string, base: string) => {
    let path: string
    let content: string | undefined
    if (id === 'tailwindcss') {
      path = resolve(TAILWIND_DIR, 'index.css')
    } else if (id.startsWith('@bxshefby/b24ui-nuxt/')) {
      path = join(runtimeDir, id.endsWith('/tailwind') ? 'sources.css' : id.split('/').pop() + '.css')
    } else if (id.startsWith('tailwindcss/')) {
      path = resolve(TAILWIND_DIR, id.slice('tailwindcss/'.length))
    } else if (id === '#build/b24ui.css' || id === '#build/b24ui-base.css') {
      path = resolve('.nuxt/b24ui.test.css')
      content = ''
    } else if (id === '#build/b24ui-tokens.css') {
      path = resolve('.nuxt/b24ui-tokens.test.css')
      content = tokensImport
    } else {
      path = resolve(base, id)
    }
    return { path, base: dirname(path), content: content ?? readFileSync(path, 'utf8') }
  }
  const index = readFileSync(join(runtimeDir, 'index.css'), 'utf8')
  const compiler = await compile(snippet ?? `@import "tailwindcss";\n${index}`, { base: runtimeDir, loadStylesheet })
  return compiler.build(candidates)
}

describe('compiled CSS', async () => {
  const entry = (tokens?: ModuleOptions['tokens']) => `@import ${JSON.stringify(join(runtimeDir, tokensEntry(tokens)))};\n`
  // До опции `runtime/index.css` импортировал токены напрямую — то же содержимое шаблона.
  it('compiles the documented Nuxt and Vue layer order with utilities last', async () => {
    const snippets = ['1.nuxt', '2.vue'].map(page => readFileSync(resolve('docs/content/docs/1.getting-started/2.installation', page + '.md'), 'utf8')
      .split('## Слои CSS')[1]!.split('```css')[1]!.split('```')[0]!)
    expect(snippets[0]).toEqual(snippets[1])
    const css = await compileLibrary(entry('full'), ['text-red-500'], snippets[0])
    expect(css).toContain('@layer theme, base, b24ui, components, utilities;')
    expect(css).toContain('@layer b24ui {')
    expect(css).toContain('.text-red-500')
  })

  const before = await compileLibrary(`@import ${JSON.stringify(join(runtimeDir, 'air-design-tokens/index.css'))};`)
  const full = await compileLibrary(entry('full'))
  const components = await compileLibrary(entry('components'))
  const decl = (css: string) => new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1]))

  it('`\'full\'` is byte-identical to the direct import', () => {
    expect(full.length).toBeGreaterThan(100_000)
    expect(full).toBe(before)
  })

  it('`\'components\'` is smaller and has no reference to a token it dropped', () => {
    const fullDecl = decl(full)
    const compDecl = decl(components)
    const dangling = [...namesIn(components)].filter(name => fullDecl.has(name) && !compDecl.has(name))

    expect(components.length).toBeLessThan(full.length * 0.8)
    expect(dangling).toEqual([])
  })

  it('preserves layout utilities and maps the Nuxt UI color aliases to Air tokens', async () => {
    const rules = await compileLibrary(entry('components'), [
      'max-w-none', 'max-h-none', 'p-0', 'm-0', 'gap-0', 'text-dimmed', 'text-muted', 'text-inverted',
      'border-accented', 'ring-accented', 'divide-accented'
    ])
    expect(rules).toMatch(/\.max-w-none\s*\{\s*max-width:\s*none;/)
    expect(rules).toMatch(/\.max-h-none\s*\{\s*max-height:\s*none;/)
    expect(rules).toMatch(/\.p-0\s*\{\s*padding:\s*0px;/)
    expect(rules).toMatch(/\.m-0\s*\{\s*margin:\s*0px;/)
    expect(rules).toMatch(/\.gap-0\s*\{\s*gap:\s*0px;/)
    expect(rules).toContain('--spacing-none: 0px')
    expect(rules).toMatch(/\.text-dimmed\s*\{\s*color:\s*var\(--ui-color-base-3\);/)
    expect(rules).toMatch(/\.text-muted\s*\{\s*color:\s*var\(--ui-color-base-2\);/)
    expect(rules).toMatch(/\.text-inverted\s*\{\s*color:\s*var\(--ui-color-base-black-fixed\);/)
    expect(rules).toMatch(/\.border-accented\s*\{\s*border-color:\s*var\(--ui-color-divider-accent\);/)
    expect(rules).toMatch(/\.ring-accented\s*\{\s*--tw-ring-color:\s*var\(--ui-color-divider-accent\);/)
    expect(rules).toMatch(/\.divide-accented[^{}]*\{\s*border-color:\s*var\(--ui-color-divider-accent\);/)
  })
})

describe('Air Button foreground', () => {
  const css = readFileSync(join(runtimeDir, 'air-design-tokens/components/button.css'), 'utf8')

  it('prefers icon-size and keeps the legacy icon override for every Air size', () => {
    expect(css).toContain('--ui-control-icon-size: initial;')
    const icons = css.match(/--ui-btn-icon-size: var\(--ui-control-icon-size, var\(--ui-control-icon, var\(--ui-control-icon-size-\w+, \d+px\)\)\);/g)
    expect(icons).toHaveLength(6)
    for (const size of ['xss', 'xs', 'sm', 'md', 'lg', 'xl']) {
      const rule = css.split(`.ui-btn.--air.ui-btn-${size} {`)[1]?.split('}')[0]
      for (const key of ['icon-size', 'px', 'gap']) expect(rule).toContain(`var(--ui-control-${key}-${size},`)
    }
  })

  it.each(['alert', 'success'])('uses the semantic filled-%s content for text and icons', (variant) => {
    const selector = `.ui-btn.--air.--style-filled-${variant}`
    const rule = css.split(selector)[1]?.split('}')[0]
    expect(rule).toContain(`--ui-btn-color: var(--ui-color-design-filled-${variant}-content)`)
  })
})
