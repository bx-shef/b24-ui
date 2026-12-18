import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CURRENT_PRODUCT, FAMILY_PRODUCTS } from '../../docs/shared/family'

const read = (file: string) => readFileSync(resolve(__dirname, '../..', file), 'utf8')

describe('переключатель UI / JS SDK / Icons (bx-shef/b24-ui#116)', () => {
  it('три продукта, адреса точные, свой сайт — путь', () => {
    expect(FAMILY_PRODUCTS.map(p => [p.code, p.label, p.to])).toEqual([
      ['ui', 'UI', '/'],
      ['sdk', 'JS SDK', 'https://b24-js-sdk.bx-shef.by/'],
      ['icons', 'Icons', 'https://b24-icons.bx-shef.by/']
    ])
    expect(FAMILY_PRODUCTS.every(p => p.title.length > 10)).toBe(true)
  })

  it('текущий продукт — UI', () => {
    expect(CURRENT_PRODUCT).toBe('ui')
    expect(FAMILY_PRODUCTS.some(p => p.code === CURRENT_PRODUCT)).toBe(true)
  })

  it('компонент: навигация с подписью, ссылки <a>, aria-current только у текущего', () => {
    const vue = read('docs/app/components/header/FamilySwitch.vue')
    expect(vue).toContain('<nav')
    expect(vue).toMatch(/aria-label="[^"]+"/)
    expect(vue).toContain('<a')
    expect(vue).toContain(':href="product.to"')
    expect(vue).toContain(`:aria-current="product.code === CURRENT_PRODUCT ? 'page' : undefined"`)
    // без клиентских условий разметка на сервере и в браузере совпадает
    expect(vue).not.toMatch(/ClientOnly|onMounted|import\.meta\.client|process\.client|useRoute|window\./)
    // состояние фокуса видно с клавиатуры
    expect(vue).toContain('focus-visible:ring')
  })

  it('шапка: рядом с логотипом в полной версии, вверху шторки в компактной', () => {
    const header = read('docs/app/components/header/Header.vue')
    expect(header).toMatch(/<LogoWithVersion no-padding \/>\s*<div v-if="!compact" class="hidden lg:block[^"]*">\s*<HeaderFamilySwitch \/>/)

    const body = read('docs/app/components/header/HeaderBody.vue')
    const switcher = body.indexOf('<HeaderFamilySwitch block')
    expect(switcher).toBeGreaterThan(-1)
    expect(switcher).toBeLessThan(body.indexOf('<B24NavigationMenu'))
    expect(switcher).toBeLessThan(body.indexOf('<B24ContentNavigation'))
  })

  it('пункты SDK и Icons в «Ресурсах» остались', () => {
    const header = read('docs/app/composables/useHeader.ts')
    expect(header).toContain(`label: 'B24 JS SDK'`)
    expect(header).toContain(`label: 'B24 Icons'`)
    expect(header.match(/https:\/\/b24-js-sdk\.bx-shef\.by\//g)?.length).toBeGreaterThanOrEqual(2)
    expect(header.match(/https:\/\/b24-icons\.bx-shef\.by\//g)?.length).toBeGreaterThanOrEqual(2)
  })
})

describe('рецепт «Таблица сделок CRM» (UI + SDK + Icons)', () => {
  const file = 'docs/content/docs/1.getting-started/8.recipes/1.crm-deals-table.md'

  it('страница и раздел навигации существуют', () => {
    expect(existsSync(resolve(__dirname, '../..', file))).toBe(true)
    expect(read('docs/content/docs/1.getting-started/8.recipes/.navigation.yml')).toContain('title: Рецепты')
  })

  it('ссылается на первоисточники: установка UI, инициализация SDK, иконки', () => {
    const md = read(file)
    expect(md).toContain('/docs/getting-started/installation/vue/')
    expect(md).toContain('/docs/getting-started/installation/nuxt/')
    expect(md).toContain('https://b24-js-sdk.bx-shef.by/docs/entry-points/frame-initialize-b24-frame')
    expect(md).toContain('https://b24-js-sdk.bx-shef.by/docs/actions/call-list')
    expect(md).toContain('/docs/getting-started/integrations/icons/vue/')
    expect(md).toContain('https://b24-icons.bx-shef.by/')
  })

  it('код: настоящие имена пакетов и методов SDK, таблица, иконки-строки', () => {
    const md = read(file)
    expect(md).toContain(`from '@bxshefby/b24jssdk'`)
    expect(md).toContain('initializeB24Frame()')
    expect(md).toContain('actions.v2.callList.make')
    expect(md).toContain('<B24Table')
    expect(md).toContain('i-bx24-')
    expect(md).not.toContain('@bitrix24/b24icons-vue')
    // удалённые в SDK 3.0.0 сокращения не используем
    expect(md).not.toMatch(/\.callListMethod\(|\.callMethod\(|\.fetchListMethod\(/)
  })

  it('ссылки внутри сайта ведут на существующие страницы', () => {
    const md = read(file)
    for (const [, slug] of md.matchAll(/\(\/docs\/components\/([a-z-]+)\//g)) {
      expect(existsSync(resolve(__dirname, '../../docs/content/docs/2.components', `${slug}.md`)), slug).toBe(true)
    }
  })
})
