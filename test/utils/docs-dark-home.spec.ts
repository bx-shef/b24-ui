import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import chatMessage from '../../src/runtime/theme/chat-message'

// Тёмная тема главной: текст без своего цвета был чёрным на тёмном (заголовки карточек «Кнопки и окно», «Таблица», «Чат» — 1,3:1),
// бейдж версии — белым на #A9B4FF (2:1), подписи кнопок без акцента — 3,2:1, теги в коде — 4,2:1, пузыри чата — зелёным на зелёном.
const read = (file: string) => readFileSync(resolve(__dirname, '../..', file), 'utf8')

describe('главная: контраст в светлой и тёмной теме', () => {
  it('заголовки карточек демо — токеном text-description, не прозрачностью унаследованного цвета', () => {
    const vue = read('docs/app/components/home/HomeShowcase.vue')
    const headings = [...vue.matchAll(/<h3 class="([^"]+)">/g)].map(m => m[1])
    expect(headings.length).toBe(5)
    for (const cls of headings) {
      expect(cls).toContain('text-description')
      expect(cls).not.toMatch(/(^|\s)opacity-/)
    }
  })

  it('у body цвет текста по умолчанию — токен base-1, он есть в каждой теме', () => {
    const css = read('docs/app/assets/css/main.css')
    expect(css).toMatch(/\nbody \{\s*color: var\(--ui-color-base-1\);\s*\}/)
    for (const file of ['003_b24_context_light', '004_b24_context_dark', '005_b24_context_edge-light', '006_b24_context_edge-dark']) {
      expect(read(`src/runtime/air-design-tokens/${file}.css`)).toMatch(/--ui-color-base-1: #/)
    }
  })

  it('edge-light: подпись кнопок без акцента темнее base-5 (#00000073)', () => {
    const css = read('docs/app/assets/css/main.css')
    expect(css).toMatch(/\.edge-light \{\s*--ui-color-design-outline-na-content: #0000009e;\s*\}/)
  })

  it('тёмная: заливка copilot (бейдж версии) не светлая #A9B4FF под белым текстом', () => {
    const css = read('docs/app/assets/css/vasilek.css')
    const dark = css.slice(css.indexOf('  .dark {'))
    expect(dark).toMatch(/--ui-color-design-filled-copilot-bg: #5a4be0;/)
    expect(dark).toMatch(/--ui-color-design-filled-copilot-stroke: #5a4be0;/)
  })

  it('тёмная подсветка кода — github-dark-high-contrast, не material-theme-palenight', () => {
    const config = read('docs/nuxt.config.ts')
    expect(config).toMatch(/const highlightTheme = \{[^}]*dark: 'github-dark-high-contrast'/)
  })
})

describe('ChatMessage (тема библиотеки): текст пузыря «message» в тёмной теме', () => {
  // #312: пузырь берёт цвета из токенов во всех темах, без `dark:` и без hex
  const content = String((chatMessage.variants.variant.message as { content: string }).content)

  it('основной цвет текста темы, а не зелёный tinted-success-content на зелёном фоне', () => {
    expect(content).toContain('[--b24ui-default-color:var(--ui-color-design-plain-content)]')
    expect(content).not.toContain('tinted-success-content')
  })

  it('фон и рамка пузыря — токены tinted-success', () => {
    expect(content).toContain('[--b24ui-default-background:var(--ui-color-design-tinted-success-bg)]')
    expect(content).toContain('[--b24ui-default-border-color:var(--ui-color-design-tinted-success-stroke)]')
  })
})
