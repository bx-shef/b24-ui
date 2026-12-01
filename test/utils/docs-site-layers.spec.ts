import { readdirSync, readFileSync } from 'node:fs'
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

  it('метаданные компонента (общий объект payload) не правятся на месте', () => {
    // ComponentPropsBody переписывал prop.type в общем meta: ComponentCode, отрисованный до него, брал
    // `(C & boolean)` (Switch), а браузер из payload — `C & true` (Select): несовпадение гидрации (#218)
    const dir = 'docs/app/components/content'
    const files = readdirSync(resolve(process.cwd(), dir)).filter(f => f.endsWith('.vue'))
      .filter(f => read(`${dir}/${f}`).includes('useFetchComponentMeta('))
    expect(files.length).toBeGreaterThan(3)
    for (const file of files) {
      const src = read(`${dir}/${file}`)
      for (const m of src.matchAll(/\b(\w+)\.(?:type|default|name|description|tags|schema|required)\s*=(?!=)/g)) {
        expect(src, `${file}: ${m[0]} — правка без копии`).toMatch(new RegExp(`const ${m[1]} = \\{ \\.\\.\\.`))
      }
    }
  })

  it('ключ useFetch/useAsyncData примера с server: false не делят два примера', () => {
    // Примеры гидратируются по видимости: пример с тем же ключом, что уже загрузил соседний, получал данные
    // сразу и рисовал список, а сервер (server: false) — пустой: несовпадение гидрации на CommandPalette (#218).
    // С загрузкой на сервере данные лежат в payload и одинаковы — общий ключ там не мешает
    const dir = 'docs/app/components/content/examples'
    const files = readdirSync(resolve(process.cwd(), dir), { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.vue'))
    const seen = new Map<string, string>()
    const dupes: string[] = []
    for (const file of files) {
      const src = read(`${dir}/${file}`)
      if (!/\buse(?:Lazy)?(?:Fetch|AsyncData)\(/.test(src) || !src.includes('server: false')) continue
      for (const [, key = ''] of src.matchAll(/\bkey:\s*'([^']+)'/g)) {
        if (seen.has(key)) dupes.push(`${key}: ${seen.get(key)} и ${file}`)
        else seen.set(key, file)
      }
    }
    expect(seen.size).toBeGreaterThan(1)
    expect(dupes).toEqual([])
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
