import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { createSdkTools } from '../../docs/server/utils/chatSdkTools'
import { docSearchResult, isDocPath, withIconKnowledge, withIconsKnowledge } from '../../docs/server/utils/knowledge'
import { getBx24Icon, searchBx24Icons } from '../../docs/server/utils/bx24Icons'

/**
 * Поля общего контракта знаний (bx-shef/b24-ui#116, https://b24-js-sdk.bx-shef.by/ai/knowledge-contract.v1.json)
 * в ответах наших инструментов MCP: обязательны `product` и `version`, у результатов поиска — `sourceUrl`.
 */

const pkg = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf-8')) as { version: string }
const icons = JSON.parse(readFileSync(resolve(process.cwd(), 'node_modules/@bxshefby/icons-json/info.json'), 'utf-8')) as { version: string }

const tool = (file: string) => readFileSync(resolve(process.cwd(), `docs/server/mcp/tools/${file}.ts`), 'utf-8')
const base = { baseUrl: '/b24ui', canonicalUrl: 'https://b24-ui.bx-shef.by' }
const pages = [{ title: 'Button', description: 'Кнопка', path: '/docs/components/button' }, { title: 'Modal', description: null, path: '/docs/components/modal/' }]

describe('MCP: поля контракта знаний', () => {
  it('версия — из корневого package.json', async () => {
    const { UI_VERSION, UI_PRODUCT } = await import('../../docs/server/utils/knowledge')
    expect(UI_VERSION).toBe(pkg.version)
    expect(UI_PRODUCT).toBe('b24-ui')
  })

  it('b24-ui-search-documentation: product, version и sourceUrl у каждой страницы', async () => {
    const result = docSearchResult(pages, base)
    expect(result).toMatchObject({ product: 'b24-ui', version: pkg.version, total: 2 })
    expect(result.pages[0]!.sourceUrl).toBe('https://b24-ui.bx-shef.by/b24ui/docs/components/button/')
    expect(result.pages.every(page => page.sourceUrl === page.url)).toBe(true)
    expect(docSearchResult(pages, { ...base, search: 'кноп' }).total).toBe(1)
    // Каждое слово запроса — в заголовке, пути или описании (как у nuxt/ui).
    expect(docSearchResult(pages, { ...base, search: 'components modal' }).pages.map(page => page.title)).toEqual(['Modal'])
    expect(docSearchResult(pages, { ...base, search: 'button кноп' }).total).toBe(1)
    expect(docSearchResult(pages, { ...base, search: 'button modal' }).total).toBe(0)
  })

  it('страница без frontmatter получает его', async () => {
    const { withKnowledgeFrontmatter } = await import('../../docs/server/utils/knowledge')
    const md = withKnowledgeFrontmatter('## Usage\n', 'https://x/y/')
    expect(md.startsWith('---\nproduct: "b24-ui"\n')).toBe(true)
    expect(md).toContain('source_url: "https://x/y/"\n---\n\n## Usage')
  })

  it('b24-ui-search-icons: product, version, iconVersion; sourceUrl у каждой иконки', async () => {
    const result = withIconsKnowledge(searchBx24Icons('trash', { limit: 3 }))
    expect(result).toMatchObject({ product: 'b24-ui', version: pkg.version, iconVersion: icons.version })
    expect(result.icons.length).toBeGreaterThan(0)
    for (const icon of result.icons) {
      expect(icon.sourceUrl).toBe(`https://b24-icons.bx-shef.by/icons/${icon.name.replace('i-bx24-', '')}`)
      expect(icon.iconVersion).toBe(icons.version)
    }
  })

  it('b24-ui-get-icon: product, version, iconVersion, sourceUrl', async () => {
    const name = searchBx24Icons('trash', { limit: 1 }).icons[0]!.name
    const icon = withIconKnowledge(getBx24Icon(name)!)
    expect(icon).toMatchObject({ product: 'b24-ui', version: pkg.version, iconVersion: icons.version, name })
    expect(icon.sourceUrl).toBe(`https://b24-icons.bx-shef.by/icons/${name.replace('i-bx24-', '')}`)
    expect(icon.svg).toContain('<svg')
  })

  it('b24-ui-get-icon: у скрытой иконки нет sourceUrl (страницы в каталоге нет)', async () => {
    const icon = withIconKnowledge(getBx24Icon('specialized-none')!)
    expect(icon.hidden).toBe(true)
    expect(icon).not.toHaveProperty('sourceUrl')
  })
})

describe('MCP: путь страницы', () => {
  it('isDocPath', () => {
    expect(isDocPath('/docs/components/button/')).toBe(true)
    expect(isDocPath('/b24ui/docs/components/button/', '/b24ui')).toBe(true)
    for (const p of ['/etc/passwd', '/docs/../x', '/docs//x', 'https://evil.example/docs/x', '/docs/a b', '/docs/', '/b24ui/../docs/x']) expect(isDocPath(p, '/b24ui'), p).toBe(false)
  })
})

describe('MCP: инструменты подключают поля контракта', () => {
  it('каждый инструмент отдаёт ответ через общий слой', () => {
    expect(tool('b24-ui-search-documentation')).toContain('docSearchResult(')
    expect(tool('b24-ui-get-documentation-page')).toContain('withKnowledgeFrontmatter(content')
    expect(tool('b24-ui-get-component')).toContain('...uiMeta()')
    expect(tool('b24-ui-get-component')).toContain('sourceUrl:')
    expect(tool('b24-ui-search-icons')).toContain('withIconsKnowledge(searchBx24Icons(')
    expect(tool('b24-ui-get-icon')).toContain('return withIconKnowledge(icon)')
  })
})

describe('чат: промпт и инструменты', () => {
  const route = readFileSync(resolve(process.cwd(), 'docs/server/api/ai.post.ts'), 'utf-8')

  it('область — три библиотеки, SDK только через инструменты SDK', () => {
    expect(route).toContain('JS SDK')
    expect(route).toContain('иконок Битрикс24')
    expect(route).toContain('b24-jssdk-search-documentation')
    expect(route).toContain('b24-jssdk-get-documentation-page')
    expect(route).toContain('API SDK по памяти не называй')
    expect(route).toContain('sourceUrl')
    expect(route).toContain('request_development')
    expect(route).toContain('БЕЗОПАСНОСТЬ')
  })

  it('чат получает ровно два инструмента SDK', () => {
    expect(Object.keys(createSdkTools()).sort()).toEqual(['b24-jssdk-get-documentation-page', 'b24-jssdk-search-documentation'])
    expect(route).toContain('...createSdkTools()')
    expect(tool('b24-ui-get-documentation-page')).toContain('isDocPath(path')
  })
})
