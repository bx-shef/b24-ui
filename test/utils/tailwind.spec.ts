import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'pathe'
import { describe, it, expect, afterAll } from 'vitest'
import { findTailwindPrefix, getTailwindLayer, getTailwindPrefix } from '../../src/utils/tailwind'

describe('getTailwindPrefix', () => {
  it.each([
    [`@import "tailwindcss"; .docs::before { content: '@import "tailwindcss" prefix(tw);'; }`, null],
    ['@import "tailwindcss" supports(--content: prefix(tw));', null],
    ['@import "tailwindcss" prefix(a1);', null],
    ['@import "tailwindcss" prefix( ui );', null],
    ['@import "tailwindcss" source("./a;b") prefix(tw);', 'tw'],
    ['@import "tailwindcss" prefix(tw);', 'tw'],
    ['@import \'tailwindcss\' source(none) prefix(ui);', 'ui'],
    ['@import "tailwindcss/theme.css" layer(theme) prefix(tw);\n@import "tailwindcss/utilities.css" layer(utilities);', 'tw'],
    ['@import "tailwindcss/utilities.css" layer(utilities);\n@import "tailwindcss/theme.css" layer(theme) prefix(tw);', 'tw'],
    ['@import "tailwindcss/theme.css" layer(theme);\n@import "tailwindcss/utilities.css" layer(utilities) prefix(tw);', null],
    ['@import "tailwindcss";\n@import "@nuxt/ui";', null],
    ['@import "tailwindcss";\n/* @import "tailwindcss" prefix(tw); */', null],
    ['@import url("tailwindcss") prefix(tw);', 'tw'],
    ['@import "@nuxt/ui";', undefined],
    ['@import "tailwindcss/preflight.css" layer(base);', undefined],
    ['@import "tailwindcss-animate" prefix(tw);', undefined]
  ])('reads %j', (css, prefix) => {
    expect(getTailwindPrefix(css)).toBe(prefix)
  })
})

describe('findTailwindPrefix', () => {
  const dir = mkdtempSync(join(tmpdir(), 'nuxt-ui-tailwind-'))
  afterAll(() => rmSync(dir, { recursive: true, force: true }))

  const file = (name: string, css: string) => {
    writeFileSync(join(dir, name), css)
    return join(dir, name)
  }

  it('follows relative imports in order through cycles and missing files', async () => {
    file('skip.css', '@import "tailwindcss" prefix(skip);')
    const entry = file('entry.css', `
      /* @import "./skip.css"; */
      @import "skip.css";
      @import "./missing.css";
      @import "./loop.css";
      @import url("./nested.css");
    `)
    file('loop.css', '@import "./entry.css";')
    const nested = file('nested.css', '@import "tailwindcss" layer(app) prefix(tw);')
    expect(await findTailwindPrefix([entry])).toEqual({ path: nested, prefix: 'tw', layer: 'app' })
  })

  it('keeps an explicit prefix when a later import omits it', async () => {
    const inner = file('inner.css', '@import "tailwindcss" prefix(inner);')
    const entry = file('direct.css', '@import "./inner.css"; @import "tailwindcss";')
    expect(await findTailwindPrefix([entry])).toMatchObject({ path: inner, prefix: 'inner' })
  })

  it('combines cascade layers and inherits the outer prefix', async () => {
    const nested = file('wrapped.css', '@import "tailwindcss" layer(inner);')
    const entry = file('outer.css', '@import "./wrapped.css" layer(app) prefix(two);')
    expect(await findTailwindPrefix([entry])).toEqual({ path: nested, prefix: 'two', layer: 'app.inner' })
  })

  it('keeps the first full import layer and last explicit prefix independently', async () => {
    const nested = file('second.css', '@import "tailwindcss" layer(inner);')
    const entry = file('multiple.css', '@import "tailwindcss" layer(root) prefix(one); @import "./second.css" layer(app) prefix(two);')
    expect(await findTailwindPrefix([entry])).toEqual({ path: nested, prefix: 'two', layer: 'root' })
  })

  it('does not place icons in the layer wrapping theme tokens alone', async () => {
    file('tokens.css', '@import "tailwindcss/theme.css" prefix(tw);')
    const entry = file('split.css', '@import "./tokens.css" layer(tokens); @import "tailwindcss/utilities.css" layer(utilities);')
    expect(await findTailwindPrefix([entry])).toMatchObject({ prefix: 'tw', layer: undefined })
  })

  it('retains the outer layer around split theme and utilities imports', async () => {
    file('parts.css', '@import "tailwindcss/theme.css" layer(theme) prefix(tw); @import "tailwindcss/utilities.css" layer(utilities);')
    const entry = file('parts-wrapper.css', '@import "./parts.css" layer(app);')
    expect(await findTailwindPrefix([entry])).toMatchObject({ prefix: 'tw', layer: 'app' })
  })

  it('does not follow non-CSS files', async () => {
    file('secret.txt', '@import "tailwindcss" prefix(skip);')
    expect(await findTailwindPrefix([file('skip-entry.css', '@import "./secret.txt";')])).toBeUndefined()
  })

  it('skips a stylesheet that only imports Tailwind CSS\'s preflight', async () => {
    const preflight = file('preflight.css', '@import "tailwindcss/preflight.css" layer(base);')
    const main = file('main-tw.css', '@import "tailwindcss" prefix(tw);')

    expect(await findTailwindPrefix([preflight, main])).toMatchObject({ path: main, prefix: 'tw' })
  })

  it('reads the first stylesheet that imports Tailwind CSS', async () => {
    const fonts = file('fonts.css', '@font-face { font-family: Inter; }')
    const main = file('main.css', '@import "tailwindcss" prefix(tw);')
    const other = file('other.css', '@import "tailwindcss";')

    expect(await findTailwindPrefix([fonts, join(dir, 'missing.css'), main, other])).toEqual({ path: main, prefix: 'tw' })
  })

  it('is undefined when no stylesheet imports Tailwind CSS', async () => {
    expect(await findTailwindPrefix([file('fonts.css', '@font-face { font-family: Inter; }')])).toBeUndefined()
  })
})

it('detects only the cascade layer around the entire Tailwind import', () => {
  expect(getTailwindLayer('@import "tailwindcss" layer(app.framework) prefix(tw);')).toBe('app.framework')
  expect(getTailwindLayer('@import "tailwindcss/theme.css" layer(theme);')).toBeUndefined()
  expect(getTailwindLayer('@import "tailwindcss" supports(--content: layer(app));')).toBeUndefined()
})

it('preserves a spaced layer and ignores blocks inside a supports condition', () => {
  const css = '@import "tailwindcss" layer( app ) supports(--tokens: {}) prefix(tw);'
  expect(getTailwindPrefix(css)).toBe('tw')
  expect(getTailwindLayer(css)).toBe('app')
})
