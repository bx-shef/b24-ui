import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

/**
 * Страница компонента на сайте документации (bx-shef/b24-ui#148): примеры и разделы API рисуются
 * на сервере, а гидратируются по видимости. Проверка по исходникам — страницы собирает Nuxt.
 */
const read = (path: string) => readFileSync(resolve(__dirname, '../../docs/app', path), 'utf8')

// исходник без комментариев: проверки смотрят на код, а не на пояснения
const code = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

const SECTIONS = ['Code', 'Example', 'Props', 'Slots', 'Emits', 'Theme']

describe('docs: ленивые примеры на страницах компонентов (#148)', () => {
  for (const name of SECTIONS) {
    it(`Component${name}: оболочка гидратирует тело по видимости и отдаёт ему атрибуты`, () => {
      const wrapper = read(`components/content/Component${name}.vue`)
      expect(wrapper).toContain(`<LazyComponent${name}Body`)
      expect(wrapper).toContain('hydrate-on-visible')
      expect(wrapper).toContain('v-bind="($attrs as any)"')
      expect(wrapper).toContain('inheritAttrs: false')
      // тело (прежний компонент) лежит рядом и не пустое
      expect(read(`components/content/Component${name}Body.vue`)).toContain('<template>')
    })
  }

  it('Code/Example: дерево разбора кода не уходит в payload (#193), код рисует CodeMarkdown', () => {
    // AST примера в useAsyncData — 150–390 КБ на пример, 4,4 МБ __NUXT_DATA__ на странице Table
    for (const name of ['Code', 'Example']) {
      const src = code(read(`components/content/Component${name}Body.vue`))
      expect(src).toContain('<CodeMarkdown')
      expect(src).not.toContain('MDCRenderer')
      expect(src).not.toContain('cachedParseMarkdown')
    }
    const block = code(read('components/CodeMarkdown.vue'))
    // сервер разбирает обычным await, без хранилищ payload
    expect(block).toMatch(/if \(import\.meta\.server\) \{\s*ast\.value = (?:trimCollapsedCode\()?await parse\(/)
    expect(block).not.toMatch(/\b(?:useAsyncData|useLazyAsyncData|useFetch|useState)\b/)
    // при гидрации разметка сервера берётся как есть: пустой Static-узел на число её узлов
    expect(block).toContain('createStaticVNode(\'\', adoptCount)')
    expect(block).toContain('getCurrentInstance()?.vnode.el')
  })

  it('Разбор markdown в useAsyncData — только с server: false (иначе AST в payload)', () => {
    const files = readdirSync(resolve(__dirname, '../../docs/app'), { recursive: true, encoding: 'utf8' })
      .filter(file => /\.(?:vue|ts)$/.test(file) && !file.startsWith('composables/cachedParseMarkdown'))
    const offenders = files.filter((file) => {
      const src = code(read(file))
      return /\b(?:useAsyncData|useLazyAsyncData)\b/.test(src) && /\b(?:cachedParseMarkdown|parseMarkdown)\(/.test(src) && !src.includes('server: false')
    })
    expect(offenders).toEqual([])
  })

  it('Theme: код темы не рендерится на сервере, но оставляет элемент для наблюдателя видимости', () => {
    const src = read('components/content/ComponentThemeBody.vue')
    expect(src).toContain('server: false')
    expect(src).toMatch(/<div v-else[^>]*h-\[260px\]/)
  })

  it('Theme: пока MDCRenderer грузит чанки, место 260px держит fallback Suspense (иначе CLS у конца страницы, #218)', () => {
    const src = read('components/content/ComponentThemeBody.vue')
    expect(src).toMatch(/<Suspense v-if="ast">\s*<MDCRenderer[^>]*\/>\s*<template #fallback>\s*<div class="h-\[260px\]"/)
  })

  it('iframe-примеры: loading="lazy" у каждого iframe с примером, иначе шесть Nuxt-приложений стартуют разом (#293)', () => {
    const files = readdirSync(resolve(__dirname, '../../docs/app'), { recursive: true, encoding: 'utf8' })
      .filter(file => file.endsWith('.vue'))
    const offenders: string[] = []
    for (const file of files) {
      const src = code(read(file))
      for (const tag of src.match(/<iframe\b[^>]*>/g) ?? []) {
        // srcdoc-формы запроса (DevRequestForm) — не примеры, они вне условия
        if (/\/examples\//.test(tag) && !/\bloading="lazy"/.test(tag)) offenders.push(`${file}: ${tag.slice(0, 80)}`)
      }
    }
    expect(offenders).toEqual([])
    // страница примера внутри iframe: тег с адресом /examples/ действительно существует
    expect(code(read('components/content/ComponentExampleBody.vue'))).toMatch(/<iframe[^>]*\/examples\//)
  })

  it('iframe-пример получает src только у экрана (#293): lazy один не спасает от шести приложений разом', () => {
    const src = code(read('components/content/ComponentExampleBody.vue'))
    expect(src).toMatch(/:src="iframeSeen \? `[^`]*\/examples\//)
    expect(src).toMatch(/useElementVisibility\(iframeEl/)
  })

  it('Prettier: воркер создаётся при первом format(), а не при старте страницы', () => {
    const src = read('plugins/prettier.ts')
    expect(src).toContain('createPrettierWorkerApi(() => new PrettierWorker())')
    expect(src).not.toMatch(/const worker = new PrettierWorker\(\)/)
  })

  it('Меню, подвал, переходы и «Помогла ли страница» гидратируются по видимости', () => {
    expect(read('layouts/docs.vue')).toMatch(/<LazyB24ContentNavigation[^>]*\shydrate-on-visible/)
    expect(read('app.vue')).toContain('<LazyFooter hydrate-on-visible />')
    const page = read('pages/docs/[...slug]/index.vue')
    expect(page).toMatch(/<LazyB24ContentSurround[^>]*hydrate-on-visible/)
    expect(page).toContain('<LazyPageFeedback hydrate-on-visible />')
  })

  it('Свёрнутые блоки кода вне экрана не раскладываются: content-visibility у CodeCollapse (#193)', () => {
    // на странице Table 29 свёрнутых примеров (~30 тыс. узлов подсветки) — секунды Style & Layout на мобильном
    const config = read('app.config.ts')
    expect(config).toMatch(/codeCollapse: \{ slots: \{ root: '\[&_pre\]:\[content-visibility:auto\] \[&_pre\]:\[contain-intrinsic-block-size:auto_80vh\]' \} \}/)
    // не у любого pre: оценка высоты блока в первом экране сдвигала страницу (CLS 0,07–0,12 на Button)
    expect(config).not.toMatch(/pre: \{ slots: \{ base: '[^']*content-visibility/)
  })
})
