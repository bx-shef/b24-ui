import { joinURL } from 'ufo'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf-8')

// bx-shef/b24-ui#116, SEO: заголовки без повторов и висящих пробелов, og:url как canonical.
describe('docs SEO meta', () => {
  it('главная не повторяет название в заголовке', () => {
    const home = read('docs/app/pages/index.vue')
    expect(home).toMatch(/titleTemplate: '%s'/)
    expect(home).not.toMatch(/titleTemplate: '%s - Bitrix24 UI'/)
  })

  it('заголовок страниц документации без пробела в конце и двойных пробелов', () => {
    const page = read('docs/app/pages/docs/[...slug]/index.vue')
    const suffix = page.match(/const titleSuffix = `([^`]*)`/)![1]
    expect(suffix).toBe('${suffix}- Bitrix24 UI${page.value?.framework === \'vue\' ? \' для Vue\' : \'\'}')
    expect(page).not.toMatch(/Bitrix24 UI \$\{/)
  })

  it('og:url совпадает с canonical', () => {
    const src = read('docs/app/composables/useCanonical.ts')
    expect(src).toMatch(/rel: 'canonical', href: `\$\{siteUrl\}\$\{pathNormal\}`/)
    expect(src).toMatch(/ogUrl: \(\) => `\$\{withoutTrailingSlash\(`\$\{config\.public\.canonicalUrl\}\$\{config\.public\.baseUrl\}`\)\}\$\{withTrailingSlash\(route\.path\)\}`/)
  })

  // Главная — со слешем, как в sitemap.xml (контракт сайтов, #193): joinURL слеш главной отбрасывает,
  // поэтому canonical и og:url склеиваются строкой.
  it('joinURL отбрасывает слеш главной — canonical склеивается строкой', () => {
    expect(joinURL('https://b24-ui.bx-shef.by', '/')).toBe('https://b24-ui.bx-shef.by')
    expect(read('docs/app/composables/useCanonical.ts')).not.toMatch(/joinURL\(siteUrl, pathNormal\)/)
  })
})
