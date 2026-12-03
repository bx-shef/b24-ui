import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

/**
 * Доступность сайта документации (bx-shef/b24-ui#148, замеры Lighthouse): кнопки и ссылки сайта
 * имеют доступное имя, подпись содержит видимый текст, ссылка в тексте не держится на одном цвете.
 * Проверка по исходникам: страницы собираются Nuxt'ом, в vitest их не смонтировать.
 */
const read = (path: string) => readFileSync(resolve(__dirname, '../../docs', path), 'utf8')

describe('docs: доступность (#148)', () => {
  it('кнопка-меню «Скопировать страницу» без подписи имеет aria-label', () => {
    expect(read('app/components/PageHeaderLinks.vue')).toMatch(/<B24Button[^>]*use-dropdown[^>]*aria-label="[^"]+"/)
  })

  it('кнопка «Слоты темы» (только иконка) имеет aria-label', () => {
    expect(read('app/components/content/ComponentThemeVisualizer.vue')).toMatch(/aria-label="Слоты темы"/)
  })

  it('«Да» / «Нет» в обратной связи: aria-label содержит видимый текст кнопки', () => {
    const src = read('app/components/PageFeedback.vue')
    expect(src).toMatch(/label="👍 Да"\s+aria-label="👍 Да[^"]*"/)
    expect(src).toMatch(/label="👎 Нет"\s+aria-label="👎 Нет[^"]*"/)
  })

  it('кнопка «⋯» в шапке страницы (только иконка) имеет aria-label', () => {
    expect(read('app/pages/docs/[...slug]/index.vue')).toMatch(/icon="i-bx24-outline-more-m"[^>]*aria-label="[^"]+"/)
  })

  it('бейдж пункта меню: фон не светлее --ui-color-accent-main-link (белый текст ≥ 4,5:1)', () => {
    // оба меню (колонка и шторка) берут вид из useNavigation: contentNavigationB24ui
    for (const file of ['app/layouts/docs.vue', 'app/components/header/HeaderBody.vue']) {
      expect(read(file)).toContain(':b24ui="contentNavigationB24ui"')
    }
    const src = read('app/composables/useNavigation.ts')
    expect(src).toMatch(/linkTrailingBadge: '[^']*bg-\(--ui-color-accent-main-link\)/)
    expect(src).not.toContain('bg-blue-500')
  })

  it('выпадающие списки витрины без видимой подписи имеют aria-label', () => {
    const src = read('app/components/home/HomeShowcase.vue')
    expect(src).toMatch(/<B24Select [^>]*aria-label="[^"]+"/)
    expect(src).toMatch(/<B24SelectMenu [^>]*aria-label="[^"]+"/)
  })

  it('ссылки в тексте подчёркнуты (app.config: prose.a)', () => {
    expect(read('app/app.config.ts')).toMatch(/prose:[\s\S]*?a:\s*\{\s*slots:\s*\{\s*base:\s*'[^']*underline/)
  })

  it('баннер cookie: ссылки подчёркнуты', () => {
    const src = read('public/cookie-consent.js')
    expect(src).toMatch(/\.bxcc a\{[^}]*text-decoration:underline/)
    expect(src).toMatch(/\.bxcs a\{[^}]*text-decoration:underline/)
  })

  it('баннер cookie на телефоне компактный: короткий текст, кнопки в ряд, выбор полный (#193)', () => {
    const src = read('public/cookie-consent.js')
    const mobile = src.slice(src.indexOf('\'@media (max-width:600px){.bxcc{'), src.indexOf('\'.bxcs{'))
    expect(mobile).toContain('.bxcc__row{flex-wrap:nowrap')
    expect(mobile).not.toContain('column')
    expect(mobile).not.toMatch(/\.bxcc button\{[^}]*width:100%/)
    expect(mobile).toContain('.bxcc__long,.bxcc__more{display:none}.bxcc__short{display:inline}')
    expect(mobile).toMatch(/max-height:40vh/)
    // три действия на месте, и на телефоне видимая подпись входит в имя кнопки
    expect(src).toMatch(/class="bxcc__no">Отказаться<span class="bxcc__more"> от всех<\/span>/)
    expect(src).toContain('class="bxcc__cfg">Настроить</button>')
    expect(src).toMatch(/class="bxcc__yes">Принять<span class="bxcc__more"> все<\/span>/)
    // окно «Настроить» с категориями не тронуто
    for (const label of ['Обязательные', 'Аналитические', 'Функциональные', 'Рекламные', 'Сохранить']) {
      expect(src).toContain(label)
    }
    expect(src).toContain('var VERSION = \'1.4.0\'')
  })

  it('подсветка кода: светлая тема с достаточным контрастом, не material-theme-lighter', () => {
    const src = read('nuxt.config.ts')
    expect(src).toContain('github-light-high-contrast')
    expect(src).not.toContain('material-theme-lighter')
  })

  it('кнопки только с иконкой/аватаром в примерах Button имеют имя', () => {
    const md = read('content/docs/2.components/button.md')
    expect(md).toContain('aria-label: \'Запустить\'')
    expect(md.match(/alt: 'Сотрудник'/g)).toHaveLength(2)
  })

  it('кнопки «+/−» строк в примерах Table (дерево, группы) имеют aria-label (#193, button-name)', () => {
    const tree = read('app/components/content/examples/table/TableTreeDataExample.vue')
    expect(tree).toMatch(/'icon': row\.getIsExpanded\(\)[^\n]*\n\s*'aria-label': row\.getIsExpanded\(\) \? 'Свернуть' : 'Развернуть'/)
    const grouped = read('app/components/content/examples/table/TableGroupedRowsExample.vue')
    expect(grouped).toMatch(/:icon="row\.getIsExpanded\(\)[^\n]*\n\s*:aria-label="row\.getIsExpanded\(\) \? 'Свернуть группу' : 'Развернуть группу'"/)
  })

  it('пример Table: флажок строки и кнопка меню не ближе 24px (#193, target-size)', () => {
    // флажок 14px у правого края своей ячейки (pe-0), кнопка — в соседней: отступ слева 12px
    expect(read('app/components/content/examples/table/TableExample.vue')).toContain(`padding: '16px 4px 16px 12px'`)
  })

  it('вложенные свойства в таблице Props: кнопка раскрытия отодвинута от ссылки описания (#193, target-size)', () => {
    expect(read('app/components/content/ComponentPropsSchema.vue')).toMatch(/<ProseCollapsible [^>]*class="mt-3 mb-0"/)
  })
})
