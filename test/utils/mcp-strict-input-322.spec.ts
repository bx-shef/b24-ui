import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { strictInput, inputObject, cacheKey } from '../../docs/server/utils/mcpInput'
import { extractSections, foundSections } from '../../docs/server/utils/extractSections'
import { docSearchResult } from '../../docs/server/utils/knowledge'

/**
 * bx-shef/b24-ui#322: агент получал пустую тему компонента и весь список страниц вместо ошибки.
 * 1. `sections: ["theme"]` — заголовок в /raw русский («## Тема»), английское имя не совпадало.
 * 2. Неизвестный параметр (`query` вместо `search`) SDK молча выбрасывал.
 * 3. У поиска иконок параметр звался `query`, у остальных — `search`.
 * 5. Ответ без фильтра — 70 и 123 КБ.
 */

const root = process.cwd()
const read = (path: string) => readFileSync(resolve(root, path), 'utf-8')
const toolsDir = 'docs/server/mcp/tools'
const tools = readdirSync(resolve(root, toolsDir)).filter(file => file.endsWith('.ts'))

/** Страница компонента так, как её отдаёт /raw: без frontmatter и без якорей `{#…}`. */
const rawPage = (name: string) => read(`docs/content/docs/2.components/${name}.md`)
  .replace(/^---\n[\s\S]*?\n---\n/, '# Page\n\n> Description\n\n')
  .replace(/ \{#[\w-]+\}$/gm, '')

describe('MCP: строгие параметры (#322)', () => {
  it('у каждого инструмента схема — strictInput, кеш — по именам параметров', () => {
    expect(tools.length).toBeGreaterThan(10)
    for (const file of tools) {
      const source = read(`${toolsDir}/${file}`)
      expect(source, file).toMatch(/inputSchema: strictInput\(\{/)
      expect(source, file).not.toMatch(/cache: '/)
    }
  })

  // Настоящий SDK в тестах не подключить (он зависимость mcp-toolkit, не корня): путь
  // через сервер — tools/list и отказ на `query` — держит дымовая проверка образа docs-image.yml.

  it('ключ кеша различает параметры с одинаковым значением', () => {
    expect(cacheKey({ search: 'form' })).not.toBe(cacheKey({ section: 'form' }))
    expect(cacheKey({ limit: 50 })).not.toBe(cacheKey({ search: '50' }))
    expect(cacheKey({ a: 1, b: 'x' })).toBe(cacheKey({ b: 'x', a: 1 }))
    expect(cacheKey({ sections: ['theme'], componentName: 'Modal' })).toBe(cacheKey({ componentName: 'Modal', sections: ['theme'], extra: undefined }))
    expect(cacheKey({})).toBe('none')
    expect(cacheKey({ path: '/docs/a:b' })).not.toMatch(/[/:]/)
  })

  it('неизвестный параметр — ошибка с перечнем допустимых', () => {
    const schema = strictInput({ search: z.string().optional(), section: z.string().optional() }) as unknown as z.ZodType
    expect(schema.safeParse({ search: 'modal' }).success).toBe(true)
    const result = schema.safeParse({ query: 'modal' })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe('Unknown parameter "query". Allowed parameters: search, section.')
  })

  it('без параметров — «none», имя ключа обрезано', () => {
    const schema = strictInput({}) as unknown as z.ZodType
    expect(schema.safeParse({}).success).toBe(true)
    const message = schema.safeParse({ ['x'.repeat(100)]: 1 }).error?.issues[0]?.message ?? ''
    expect(message).toContain('Allowed parameters: none.')
    expect(message.length).toBeLessThan(120)
  })

  it('чат сайта собирает JSON Schema из строгой схемы и из сырой', () => {
    const chat = read('docs/server/utils/chatTools.ts')
    expect(chat).toContain('inputObject(def.inputSchema)')
    expect(chat).toContain('input.safeParse(args ?? {})')
    expect(chat).toContain('def.handler(parsed.data, {})')
    const strict = z.toJSONSchema(inputObject(strictInput({ search: z.string() }))) as Record<string, any>
    expect(strict.properties.search.type).toBe('string')
    expect(strict.additionalProperties).toBe(false)
    expect((z.toJSONSchema(inputObject({ id: z.string() })) as Record<string, any>).properties.id.type).toBe('string')
  })
})

describe('MCP: разделы страницы компонента (#322)', () => {
  const modal = rawPage('modal')

  it('theme, usage, examples, api находятся по английскому имени', () => {
    expect(foundSections(modal, ['theme', 'usage', 'examples', 'api', 'accessibility', 'changelog'])).toEqual(['theme', 'usage', 'examples', 'api', 'accessibility'])
    const theme = extractSections(modal, ['theme'])
    expect(theme).toContain('## Тема')
    // В исходнике тема — компонент; /raw разворачивает его в `slots:` (проверяет дымовая проверка образа).
    expect(theme).toContain(':component-theme')
    expect(theme).not.toContain('## Использование')
  })

  it('повтор и отсутствующий раздел: найденные и недостающие (как считает get-component)', () => {
    const requested = [...new Set(['theme', 'theme', 'changelog'])]
    const returned = foundSections(modal, requested)
    expect(returned).toEqual(['theme'])
    expect(requested.filter(section => !returned.includes(section))).toEqual(['changelog'])
    expect(read(`${toolsDir}/b24-ui-get-component.ts`)).toContain('sections = [...new Set(sections)]')
  })

  it('имя раздела из прототипа объекта не роняет поиск', () => {
    for (const name of ['constructor', '__proto__', 'toString']) {
      expect(foundSections(modal, [name])).toEqual([])
      expect(() => extractSections(modal, [name])).not.toThrow()
    }
  })

  it('доступность с значком версии и русский заголовок как есть', () => {
    const page = '# T\n\n> D\n\n## Доступность `2.14+`\n\nтекст\n\n## Тема\n\nтема'
    expect(foundSections(page, ['accessibility', 'Тема'])).toEqual(['accessibility', 'Тема'])
    expect(extractSections(page, ['accessibility'])).toContain('текст')
  })

  it('get-component называет найденные и отсутствующие разделы', () => {
    const tool = read(`${toolsDir}/b24-ui-get-component.ts`)
    expect(tool).toContain('returned = foundSections(fullDocumentation, sections)')
    expect(tool).toContain('sections_returned: returned')
    expect(tool).toContain('sections_missing: missing')
  })
})

describe('MCP: поиск (#322)', () => {
  it('у поиска иконок параметр search, query — синоним', () => {
    const tool = read(`${toolsDir}/b24-ui-search-icons.ts`)
    expect(tool).toMatch(/search: z\.string\(\)/)
    expect(tool).toContain('const term = (search ?? query ?? \'\').trim()')
    expect(tool).toContain('searchBx24Icons(term,')
    expect(read('docs/app/components/chat/Chat.vue')).toContain('input.search || input.query')
  })

  it('ответ без фильтра ограничен и называет остаток', () => {
    const pages = Array.from({ length: 70 }, (_, i) => ({ title: `P${i}`, description: '', path: `/docs/p${String(i).padStart(2, '0')}` }))
    const limited = docSearchResult(pages, { baseUrl: '', canonicalUrl: 'https://x', limit: 50 })
    expect(limited.pages).toHaveLength(50)
    expect(limited.total).toBe(70)
    expect(limited.omitted).toBe(20)
    expect(limited.hint).toContain('20 more pages')
    expect(docSearchResult(pages, { baseUrl: '', canonicalUrl: 'https://x', limit: 0 }).pages).toHaveLength(0)
    const all = docSearchResult(pages, { baseUrl: '', canonicalUrl: 'https://x' })
    expect(all.pages).toHaveLength(70)
    expect('omitted' in all).toBe(false)
    expect(read(`${toolsDir}/b24-ui-search-documentation.ts`)).toContain('limit: limit ?? 50')
    expect(read(`${toolsDir}/b24-ui-search-components.ts`)).toContain('results.slice(0, limit ?? 50)')
  })

  it('«шторка» есть в ключевых словах Modal, Slideover и Drawer', () => {
    for (const name of ['modal', 'slideover']) {
      expect(read(`docs/content/docs/2.components/${name}.md`).split('\n---')[0]).toMatch(/^ {2}- шторка$/m)
    }
    expect(read('docs/content/docs/2.components/drawer.md')).toMatch(/шторка/)
  })

  it('дымовая проверка образа ловит неизвестный параметр и пустую тему', () => {
    const workflow = read('.github/workflows/docs-image.yml')
    expect(workflow).toContain('Allowed parameters: search, section, limit')
    expect(workflow).toContain('"sections":["theme"]}}|slots')
    expect(workflow).not.toMatch(/b24-ui-search-components","arguments":\{"query"/)
  })
})
