import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

/**
 * Левое меню сайта документации — `B24ContentNavigation` по дереву Nuxt Content,
 * как на сайте nuxt/ui (`docs/app/layouts/docs.vue`, `HeaderBody.vue`).
 * Проверка по исходникам: страницы собирает Nuxt.
 */
const read = (path: string) => readFileSync(resolve(__dirname, '../../docs/app', path), 'utf8')

const MENUS = ['layouts/docs.vue', 'components/header/HeaderBody.vue']

describe('docs: левое меню на ContentNavigation', () => {
  for (const file of MENUS) {
    it(`${file}: меню разделов — ContentNavigation в виде прежнего меню, без раскрытия-скрытия групп`, () => {
      const src = read(file)
      const tag = src.match(/<(?:Lazy)?B24ContentNavigation\b[^>]*>/)?.[0]
      expect(tag, 'ContentNavigation в меню').toBeTruthy()
      expect(tag).toContain(':navigation="')
      // вид прежнего меню на NavigationMenu: без полосы подсветки, свои классы
      expect(tag).not.toMatch(/\shighlight\b/)
      expect(tag).toContain(':b24ui="contentNavigationB24ui"')
      expect(tag).toContain(':collapsible="false"')
      // дерево разделов больше не собирается на NavigationMenu
      expect(src).not.toContain('navigationMenuByCategory')
      expect(src).not.toMatch(/<(?:Lazy)?B24NavigationMenu\b[^>]*:items="(?:filteredNavigation|navigation\w*ByCategory)"/)
    })
  }

  it('useNavigation: дерево для ContentNavigation, пути со слешем в конце', () => {
    const src = read('composables/useNavigation.ts')
    expect(src).not.toContain('navigationMenuByCategory')
    expect(src).toMatch(/contentNavigationByCategory = computed<ContentNavigationLink\[\]>/)
    // пререндер со слешем в конце: без него href расходится при гидратации
    expect(src).toMatch(/function toContentNavigationLink[\s\S]*?path: withTrailingSlash\(item\.path\)/)
  })

  it('вид пункта — вертикальный пункт прежнего меню (токены --menu-item-*), без линии-«дерева»', () => {
    const src = read('composables/useNavigation.ts')
    const block = src.slice(src.indexOf('export const contentNavigationB24ui'), src.indexOf('const GROUP_LINK'))
    expect(block).toContain('menu-item-vertical')
    expect(block).toContain('bg-(--menu-item-background)')
    expect(block).toContain('aria-[current=page]:[--menu-item-background:var(--menu-item-background-active)]')
    expect(block).toMatch(/listWithChildren: '[^']*border-0/)
    // наведение в тёмной теме видно: штатный --menu-item-background-hover там 3% чёрного
    expect(block).toContain('dark:hover:bg-(--ui-color-design-plain-na-focused-bg)')
    // значок группы — у каждой страницы, как раньше
    expect(src).toMatch(/icon: groupIcon \?\? icon/)
  })
})
