import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

/**
 * Страница компонента на сайте документации (bx-shef/b24-ui#148): примеры и разделы API рисуются
 * на сервере, а гидратируются по видимости. Проверка по исходникам — страницы собирает Nuxt.
 */
const read = (path: string) => readFileSync(resolve(__dirname, '../../docs/app', path), 'utf8')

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

  it('Code/Example: разобранный пример берётся из payload (иначе mismatch и повторный разбор в браузере)', () => {
    for (const name of ['Code', 'Example']) {
      expect(read(`components/content/Component${name}Body.vue`)).toContain('getCachedData: (key, nuxtApp) => nuxtApp.payload.data[key]')
    }
  })

  it('Theme: код темы не рендерится на сервере, но оставляет элемент для наблюдателя видимости', () => {
    const src = read('components/content/ComponentThemeBody.vue')
    expect(src).toContain('server: false')
    expect(src).toMatch(/<div v-else[^>]*h-\[260px\]/)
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
