import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { filterTemplates, findTemplate, templatePrompt, templateSummary } from '../../docs/server/utils/templates'

/**
 * Шаблоны в MCP (`b24-ui-list-templates`, `b24-ui-get-template`, ресурс `resource://bitrix24-ui/templates`,
 * промпт `b24-ui-setup-project-with-template`) читают одну коллекцию — docs/content/templates.yml.
 * Своих списков шаблонов в коде MCP нет: каталог меняется — выдача меняется сама.
 */

const root = process.cwd()
const read = (path: string) => readFileSync(resolve(root, path), 'utf-8')

const items = [
  { title: 'Dashboard', framework: 'nuxt', description: 'n', links: [{ label: 'Демо', to: 'https://d/' }] },
  { title: 'Dashboard', framework: 'vue', description: 'v', id: 'dashboard-vue', repository: 'bx-shef/b24-ui-template-dashboard-vue', open_links: [{ label: 'GitHub', to: 'https://g/' }] },
  { title: 'Chat', framework: 'nuxt', description: 'c', id: 'chat' }
]

describe('MCP: шаблоны', () => {
  it('фильтр по фреймворку без учёта регистра, неизвестный — пусто', () => {
    expect(filterTemplates(items, 'VUE').map(item => item.description)).toEqual(['v'])
    expect(filterTemplates(items, 'svelte')).toEqual([])
    expect(filterTemplates(items)).toHaveLength(3)
  })

  it('поиск по заголовку, по id и с уточнением фреймворка', () => {
    expect(findTemplate(items, 'dashboard')?.framework).toBe('nuxt')
    expect(findTemplate(items, 'Dashboard', 'vue')?.framework).toBe('vue')
    expect(findTemplate(items, 'dashboard-vue')?.framework).toBe('vue')
    expect(findTemplate(items, ' CHAT ')?.description).toBe('c')
    expect(findTemplate(items, 'chat', 'vue')).toBeUndefined()
    expect(findTemplate(items, '')).toBeUndefined()
    expect(findTemplate(items, 'nope')).toBeUndefined()
  })

  it('id важнее заголовка', () => {
    const clash = [{ title: 'chat-vue', framework: 'nuxt' }, { title: 'Chat', id: 'chat-vue', framework: 'vue' }]
    expect(findTemplate(clash, 'chat-vue')?.framework).toBe('vue')
  })

  it('строка промпта — только id, заголовок, фреймворк, описание, репозиторий и ссылки', () => {
    expect(templateSummary(items[0]!)).toEqual({ title: 'Dashboard', framework: 'nuxt', description: 'n', links: [{ label: 'Демо', to: 'https://d/' }] })
    expect(templateSummary(items[1]!)).toEqual({ id: 'dashboard-vue', title: 'Dashboard', framework: 'vue', description: 'v', repository: 'bx-shef/b24-ui-template-dashboard-vue', readme: 'https://github.com/bx-shef/b24-ui-template-dashboard-vue#readme', links: [{ label: 'GitHub', to: 'https://g/' }] })
  })

  it('промпт подбора — по-русски: задача, фреймворк, демо, репозиторий, README, адаптация', () => {
    const text = templatePrompt('акционная посадочная мебельной мастерской', items)
    expect(text.startsWith('Подбери шаблон для задачи «акционная посадочная мебельной мастерской» по опубликованному каталогу')).toBe(true)
    expect(text).toContain('Укажи фреймворк, ссылку на демо, репозиторий и README.')
    expect(text).toContain('Если точного совпадения нет')
    expect(text).toContain('объясни, что потребуется адаптировать')
    expect(text).not.toMatch(/Guide me|Pick the closest/)
    expect(text).toContain('#readme')
    expect(text).not.toContain('другом фреймворке —')
  })

  it('промпт с framework: свои шаблоны первыми, чужие — отдельно для пояснения', () => {
    const text = templatePrompt('календарь', items, 'vue')
    const [own, other] = text.split('Шаблоны на другом фреймворке')
    expect(text).toContain('«календарь» на Vue')
    expect(own).toContain('"dashboard-vue"')
    expect(own).not.toContain('"chat"')
    expect(other).toContain('"chat"')
    expect(templatePrompt('x', items, 'nuxt')).toContain('на Nuxt')
  })

  it('MCP каталога говорит по-русски: заголовки, описания, параметры, ошибка', () => {
    for (const file of [
      'docs/server/mcp/tools/b24-ui-list-templates.ts',
      'docs/server/mcp/tools/b24-ui-get-template.ts',
      'docs/server/mcp/resources/b24-ui-templates.ts',
      'docs/server/mcp/prompts/b24-ui-setup-project-with-template.ts'
    ]) {
      const source = read(file)
      for (const [, text] of source.matchAll(/(?:title|description|message): [`']([^`']+)[`']/g)) {
        expect(text, `${file}: ${text}`).toMatch(/\p{Script=Cyrillic}/u)
      }
      for (const [, text] of source.matchAll(/\.describe\('([^']+)'\)/g)) {
        expect(text, `${file}: ${text}`).toMatch(/\p{Script=Cyrillic}/u)
      }
    }
    expect(read('docs/server/mcp/tools/b24-ui-get-template.ts')).toContain('не найден в опубликованном каталоге')
  })

  it('инструменты, ресурс и промпт берут шаблоны из коллекции templates, а не из своего списка', () => {
    for (const file of [
      'docs/server/mcp/tools/b24-ui-list-templates.ts',
      'docs/server/mcp/tools/b24-ui-get-template.ts',
      'docs/server/mcp/resources/b24-ui-templates.ts',
      'docs/server/mcp/prompts/b24-ui-setup-project-with-template.ts'
    ]) {
      const source = read(file)
      expect(source, file).toContain('queryCollection(event, \'templates\')')
      expect(source, file).not.toMatch(/github\.com|templates\.bx-shef\.by/)
    }
    expect(read('docs/content.config.ts')).toMatch(/templates: defineCollection\(\{[\s\S]*?source: 'templates\.yml'/)
  })
})

describe('навык b24-ui-nuxt: ресурсы и промпты MCP', () => {
  it('называет только ресурсы и промпты, которые есть у сервера', async () => {
    const { glob } = await import('tinyglobby')
    const files = await glob('**/*.md', { cwd: resolve(root, 'skills/b24-ui-nuxt') })
    const text = files.map(file => read(`skills/b24-ui-nuxt/${file}`)).join('\n')
    const resources = new Set((await glob('*.ts', { cwd: resolve(root, 'docs/server/mcp/resources') }))
      .map(file => read(`docs/server/mcp/resources/${file}`).match(/uri: '([^']+)'/)?.[1]))
    const prompts = new Set((await glob('*.ts', { cwd: resolve(root, 'docs/server/mcp/prompts') })).map(file => file.replace(/\.ts$/, '')))

    const namedResources = [...text.matchAll(/resource:\/\/bitrix24-ui\/[a-z-]+/g)].map(match => match[0])
    const namedPrompts = [...text.matchAll(/b24-ui-(?:setup|find|implement)-[a-z-]*[a-z]/g)].map(match => match[0])
    expect(namedResources).toContain('resource://bitrix24-ui/templates')
    expect(namedPrompts).toContain('b24-ui-setup-project-with-template')
    expect(namedResources.filter(uri => !resources.has(uri))).toEqual([])
    expect(namedPrompts.filter(name => !prompts.has(name))).toEqual([])
  })

  it('не называет шаблоны по имени: каталог читают через MCP', () => {
    const titles = [...read('docs/content/templates.yml').matchAll(/^ {2}- title: '?([^'\n]+?)'?$/gm)].map(match => match[1]!)
    expect(titles.length).toBeGreaterThan(0)
    const skill = read('skills/b24-ui-nuxt/SKILL.md')
    expect(skill).toContain('b24-ui-list-templates')
    expect(skill).not.toMatch(/templateName: '/)
  })
})
