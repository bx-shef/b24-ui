import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

/**
 * Код примеров на страницах компонентов (bx-shef/b24-ui#218): у примера два варианта — Nuxt и Vue,
 * виден один (переключатель — CSS по `html[data-framework]`). Подсветка обоих на сервере давала на
 * странице Table 60 `<pre>` и ~33 тыс. из 38 тыс. узлов DOM. Сервер подсвечивает только видимый по
 * умолчанию вариант (Nuxt), скрытый (Vue) уходит в HTML кодом без подсветки и подсвечивается в
 * браузере, когда его выбирают. Проверка по исходникам — страницы собирает Nuxt.
 */
const read = (path: string) => readFileSync(resolve(__dirname, '../../docs/app', path), 'utf8')

// исходник без комментариев: проверки смотрят на код, а не на пояснения
/** Вырезает всё между `open` и `close` (включая их) проходом по индексам — без регулярок по HTML */
const cut = (src: string, open: string, close: string) => {
  let out = ''
  let pos = 0
  for (let at = src.indexOf(open); at !== -1; at = src.indexOf(open, pos)) {
    out += src.slice(pos, at)
    const end = src.indexOf(close, at + open.length)
    pos = end === -1 ? src.length : end + close.length
  }
  return out + src.slice(pos)
}
const code = (src: string) => cut(cut(src, '/*', '*/'), '<!--', '-->').replace(/^\s*\/\/.*$/gm, '')

/** Все `<CodeMarkdown …>` шаблона с атрибутами */
const blocks = (src: string) => [...src.matchAll(/<CodeMarkdown\b([^>]*)>/g)].map(m => m[1]!)

describe('docs: скрытый вариант кода (Vue) не подсвечивается на сервере (#218)', () => {
  for (const name of ['Code', 'Example']) {
    it(`Component${name}Body: Nuxt и Vue — отдельные блоки, Vue — с defer-highlight и active по выбору`, () => {
      const src = code(read(`components/content/Component${name}Body.vue`))
      // оба варианта больше не склеиваются в один markdown (иначе сервер подсветит оба)
      expect(src).not.toMatch(/'nuxt-only'\)\s*\+/)
      const list = blocks(src)
      expect(list).toHaveLength(2)
      const [nuxt, vue] = list as [string, string]
      expect(nuxt).toContain(':markdown="code.nuxt"')
      expect(nuxt).not.toContain('defer-highlight')
      expect(vue).toContain(':markdown="code.vue"')
      expect(vue).toMatch(/\sdefer-highlight\b/)
      expect(vue).toContain(':active="framework === \'vue\'"')
      expect(src).toMatch(/v-if="code\.vue"/)
      expect(src).toContain('useFrameworks()')
    })
  }

  it('CodeMarkdown: на сервере defer-highlight разбирается без подсветки, в браузере — когда блок виден', () => {
    const src = code(read('components/CodeMarkdown.vue'))
    expect(src).toMatch(/deferHighlight: \{ type: Boolean, default: false \}/)
    // сервер: разбор с wantHighlight(), а он для defer-highlight на сервере — false
    expect(src).toMatch(/if \(import\.meta\.server\) \{\s*ast\.value = trimCollapsedCode\(await parse\(props\.markdown, wantHighlight\(\)\)\)/)
    expect(src).toMatch(/function wantHighlight\(\) \{\s*if \(!props\.deferHighlight\) return true\s*if \(import\.meta\.server\) return false/)
    // флаг подсветки доходит до разбора
    expect(src).toContain('cachedParseMarkdown(markdown, { highlight })')
    expect(src).toContain('cachedParseMarkdown(formatted, { highlight })')
    // браузер: после гидрации (выбор Vue запомнен) и при переключении
    expect(src).toMatch(/onMounted\(highlightIfShown\)/)
    expect(src).toMatch(/watch\(\(\) => props\.active, highlightIfShown\)/)
  })

  it('CodeMarkdown: у Static-узла разметки сервера нет key (иначе после двух отрисовок код удваивается)', () => {
    // cloneVNode берёт key только из props: узел с key = 'ssr' не совпадал со своей копией, Vue вставлял
    // разметку заново, и после смены `active` и замены деревом на странице оставались оба блока
    const src = code(read('components/CodeMarkdown.vue'))
    expect(src).toContain('createStaticVNode(\'\', adoptCount)')
    expect(src).not.toMatch(/ssrNodes(?:!|\?)?\.key\s*=/)
    expect(src).not.toMatch(/key:\s*'ssr'/)
  })

  it('cachedParseMarkdown: highlight: false доходит до parseMarkdown и кешируется отдельно', () => {
    const src = code(read('composables/cachedParseMarkdown.ts'))
    expect(src).toContain('parseMarkdown(markdown, highlight ? {} : { highlight: false })')
    expect(src).toMatch(/const key = highlight \? markdown : /)
  })

  it('Скрипт в <head> читает ту же cookie, что useFrameworks (иначе выбор Vue прыгает после гидрации)', () => {
    const cookie = read('composables/useFrameworks.ts').match(/useCookie\(\s*'([^']+)'/)?.[1]
    expect(cookie).toBeTruthy()
    expect(read('plugins/data.ts')).toContain(`getCookie('${cookie}')`)
  })
})

describe('docs: свёрнутый код («Показать код») — подсветка только видимых строк (#218)', async () => {
  const { trimCollapsedCode, COLLAPSED_HIGHLIGHT_LINES } = await import('../../docs/app/utils/collapsed-code')

  // строка подсветки Shiki в дереве MDC: span.line с токенами, перевод строки — внутри последнего токена
  const line = (n: number) => ({
    type: 'element',
    tag: 'span',
    props: { class: 'line', line: n },
    children: [
      { type: 'element', tag: 'span', props: { style: '--shiki-light:#000' }, children: [{ type: 'text', value: `const a${n}` }] },
      { type: 'element', tag: 'span', props: { style: '--shiki-light:#111' }, children: [{ type: 'text', value: ` = ${n}\n` }] }
    ]
  })
  const pre = (lines: number) => ({
    type: 'element',
    tag: 'pre',
    props: { code: 'full code', language: 'vue' },
    children: [{ type: 'element', tag: 'code', props: {}, children: Array.from({ length: lines }, (_, i) => line(i + 1)) }]
  })
  const doc = (inner: any) => ({ data: {}, body: { type: 'root', children: [inner] } })
  const collapse = (inner: any) => ({ type: 'element', tag: 'code-collapse', props: {}, children: [inner] })
  const textOf = (n: any): string => n.type === 'text' ? n.value : (n.children ?? []).map(textOf).join('')

  it('в свёрнутом блоке: первые строки — подсветка, остальное — один текстовый узел, текст кода целиком', () => {
    const ast = doc(collapse({ type: 'element', tag: 'div', props: { class: 'nuxt-only' }, children: [pre(40)] }))
    const out = trimCollapsedCode(ast)
    const code = out.body.children[0].children[0].children[0].children[0]
    expect(code.tag).toBe('code')
    expect(code.children).toHaveLength(COLLAPSED_HIGHLIGHT_LINES + 1)
    expect(code.children.slice(0, COLLAPSED_HIGHLIGHT_LINES).every((n: any) => n.props?.class === 'line')).toBe(true)
    const rest = code.children.at(-1)
    expect(rest.type).toBe('text')
    expect(rest.value.split('\n')).toHaveLength(40 - COLLAPSED_HIGHLIGHT_LINES + 1)
    expect(rest.value.startsWith(`const a${COLLAPSED_HIGHLIGHT_LINES + 1} = `)).toBe(true)
    // весь код в разметке, ни строка не потерялась
    expect(textOf(code)).toBe(textOf(ast.body.children[0].children[0].children[0].children[0]))
    // свойство code (копирование) не тронуто
    expect(out.body.children[0].children[0].children[0].props.code).toBe('full code')
  })

  it('исходное дерево (кеш разбора) не меняется', () => {
    const ast = doc(collapse(pre(40)))
    const before = JSON.stringify(ast)
    const out = trimCollapsedCode(ast)
    expect(JSON.stringify(ast)).toBe(before)
    expect(out).not.toBe(ast)
  })

  it('развёрнутый код, короткий свёрнутый и код без подсветки — без изменений', () => {
    const open = doc(pre(40))
    expect(trimCollapsedCode(open)).toBe(open)
    const short = doc(collapse(pre(COLLAPSED_HIGHLIGHT_LINES)))
    expect(trimCollapsedCode(short)).toBe(short)
    const plain = doc(collapse({ type: 'element', tag: 'pre', props: {}, children: [{ type: 'element', tag: 'code', props: {}, children: [{ type: 'text', value: 'a\nb\n'.repeat(30) }] }] }))
    expect(trimCollapsedCode(plain)).toBe(plain)
  })

  it('CodeMarkdown обрезает только на сервере; разворачивание оживляет блок полной подсветкой', () => {
    const src = code(read('components/CodeMarkdown.vue'))
    expect(src.match(/trimCollapsedCode\(/g)).toHaveLength(1)
    expect(src).toMatch(/if \(import\.meta\.server\) \{\s*ast\.value = trimCollapsedCode\(/)
    // клик до оживления повторяется на новой разметке
    expect(src).toContain('onClickCapture: onClick')
  })
})
