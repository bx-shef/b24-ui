import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// #303: браузерная подсветка MDC включается заранее, иначе длинный код уходит в адрес GET и получает 414.
const root = resolve(__dirname, '../..')
const plugin = readFileSync(join(root, 'docs/app/plugins/mdc-highlighter.client.ts'), 'utf-8')

// Все установленные копии @nuxtjs/mdc: после обновления их может быть несколько версий.
function mdcRuntimes(): string[] {
  const pnpm = join(root, 'node_modules/.pnpm')
  return readdirSync(pnpm)
    .filter(d => d.startsWith('@nuxtjs+mdc@'))
    .map(d => readFileSync(join(pnpm, d, 'node_modules/@nuxtjs/mdc/dist/runtime/highlighter/rehype-nuxt.js'), 'utf-8'))
}

describe('docs: MDC highlights code in the browser', () => {
  it('sets the flag MDC reads, before other plugins', () => {
    expect(plugin).toMatch(/sessionStorage\.setItem\(MDC_HIGHLIGHTER_KEY, 'browser'\)/)
    expect(plugin).toMatch(/MDC_HIGHLIGHTER_KEY = 'mdc-shiki-highlighter'/)
    expect(plugin).toMatch(/enforce: 'pre'/)
  })

  it('MDC still reads that flag (an upgrade that drops it brings the 414 back)', () => {
    const runtimes = mdcRuntimes()
    expect(runtimes.length).toBeGreaterThan(0)
    for (const code of runtimes) {
      // MDC 0.23.7 extracted the same key into a constant.
      const key = code.includes('const storageKey = "mdc-shiki-highlighter"') ? 'storageKey' : '"mdc-shiki-highlighter"'
      expect(code).toContain(`window.sessionStorage.getItem(${key}) === "browser"`)
    }
  })

  it('the server keeps its highlight route', () => {
    expect(readFileSync(join(root, 'docs/nuxt.config.ts'), 'utf-8')).toMatch(/noApiRoute: false/)
  })
})
