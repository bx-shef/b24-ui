import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Логотип сайта — знак «Василёк» и название «UI» (как у bx-shef/b24-js-sdk: «Василёк» + «JS SDK»).
// Товарного логотипа Bitrix24 (SVG с цветом #2fc6f6 и часами) в шапке нет.
const read = (file: string) => readFileSync(resolve(__dirname, '../..', file), 'utf8')

const B24_PRODUCT_MARK = /#2fc6f6|0 0 174 33|b24_com/i

describe('логотип сайта', () => {
  const logo = read('docs/app/components/Logo.vue')
  const withVersion = read('docs/app/components/LogoWithVersion.vue')
  const header = read('docs/app/components/header/Header.vue')

  it('Logo.vue — знак «Василёк» из Cornflower.vue и текст «UI», без товарного логотипа Bitrix24', () => {
    expect(logo).not.toMatch(B24_PRODUCT_MARK)
    expect(logo).toContain('<Cornflower')
    expect(logo).toMatch(/>UI<\/text>/)
    expect(logo).toContain('\'Inter Tight\'')
    expect(logo).toContain('font-weight="700"')
    expect(logo).toMatch(/role="img"\s+aria-label="[^"]+"/)
  })

  it('знак «Василёк» один на сайт: градиент «Ледяной неон» только в Cornflower.vue', () => {
    const mark = read('docs/app/components/Cornflower.vue')
    for (const stop of ['#6E5BFF', '#3FA9FF', '#7CFFE4']) {
      expect(mark).toContain(stop)
      expect(logo).not.toContain(stop)
    }
  })

  it('шапка: LogoWithVersion — только Logo (знак не повторяется), ссылка на главную с подписью, бейдж версии', () => {
    expect(header).toContain('<LogoWithVersion no-padding />')
    expect(withVersion).not.toMatch(B24_PRODUCT_MARK)
    expect(withVersion).not.toContain('<Cornflower')
    expect(withVersion).toContain('<Logo collapsed aria-hidden="true"')
    expect(withVersion).toContain('<span>bx-shef UI</span>')
    expect(withVersion.match(/<Logo\b/g)?.length).toBe(1)
    expect(withVersion).toMatch(/<NuxtLink\s+to="\/"[^>]*aria-label="bx-shef UI"/)
    expect(withVersion).toContain(':label="`v${config.version}`"')
  })

  it('шапка и её компоненты не рисуют товарный логотип Bitrix24', () => {
    for (const file of ['header/Header.vue', 'header/HeaderBody.vue', 'Footer.vue']) {
      expect(read(`docs/app/components/${file}`)).not.toMatch(B24_PRODUCT_MARK)
    }
  })
})
