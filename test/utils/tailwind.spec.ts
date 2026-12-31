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
      @import url( "./nested.css" );
      @import "./skip.css";
    `)
    file('loop.css', '@import "./entry.css";')
    const nested = file('nested.css', '@import "tailwindcss" layer(app) prefix(tw);')
    expect(await findTailwindPrefix([entry])).toEqual({ path: nested, prefix: 'tw', layer: 'app' })
  })

  it('prefers a direct unprefixed import over nested stylesheets', async () => {
    file('inner.css', '@import "tailwindcss" prefix(inner);')
    const entry = file('direct.css', '@import "./inner.css"; @import "tailwindcss";')
    expect(await findTailwindPrefix([entry])).toMatchObject({ path: entry, prefix: null })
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
