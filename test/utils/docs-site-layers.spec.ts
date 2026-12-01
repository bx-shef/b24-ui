import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf-8')

describe('docs site: гидрация и слои', () => {
  it('у кода примера нет ключа useAsyncData, который мог бы разойтись на сервере и в браузере', () => {
    // Date.now() в ключе давал «Hydration node mismatch» на каждом примере ComponentCode; код рисует
    // CodeMarkdown без useAsyncData (#193) — ключа и его расхождения нет
    const code = read('docs/app/components/content/ComponentCodeBody.vue')
    expect(code).not.toContain('const codeKey')
    expect(code).toContain('<CodeMarkdown')
    expect(code).not.toMatch(/Date\.now\(\)/)
  })

  it('портал оверлеев превью — слой выше страницы (подсказка не уходит под оглавление)', () => {
    const css = read('docs/app/assets/css/vasilek.css')
    expect(css).toMatch(/#vsk-preview-portal\s*\{\s*position:\s*relative;\s*z-index:\s*60;\s*\}/)
  })

  it('ссылка на REST API одна и та же на сервере и в браузере, русская', () => {
    const header = read('docs/app/composables/useHeader.ts')
    expect(header).toMatch(/b24DocsLink = computed\(\(\) => 'https:\/\/apidocs\.bitrix24\.ru\/'\)/)
    expect(header).not.toMatch(/navigator/)
  })

  it('«Запрос на разработку»: в «Ресурсах» и мобильном меню — offer.bx-shef.by, в подвале — форма сайта', () => {
    const header = read('docs/app/composables/useHeader.ts')
    expect(header).toMatch(/const OFFER_URL = 'https:\/\/offer\.bx-shef\.by\/'/)
    expect(header.match(/to: OFFER_URL/g)).toHaveLength(2)
    expect(read('docs/app/components/Footer.vue')).toMatch(/:to="DEV_REQUEST_URL"/)
  })
})
