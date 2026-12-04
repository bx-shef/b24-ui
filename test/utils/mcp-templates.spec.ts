import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { ADAPTATION_RULES, filterTemplates, findTemplate, templateAdaptationPrompt, templatePrompt, templateSummary } from '../../docs/server/utils/templates'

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
    expect(templateSummary(items[1]!)).toEqual({ id: 'dashboard-vue', title: 'Dashboard', framework: 'vue', description: 'v', repository: 'bx-shef/b24-ui-template-dashboard-vue', source: 'https://github.com/bx-shef/b24-ui-template-dashboard-vue', readme: 'https://github.com/bx-shef/b24-ui-template-dashboard-vue#readme', links: [{ label: 'GitHub', to: 'https://g/' }] })
  })

  it('с ревизией демо исходники и README — на этой ревизии, а не на main; оригинал — upstream', () => {
    const sha = 'a'.repeat(40)
    const summary = templateSummary({ ...items[1]!, revision: sha, sources: ['https://github.com/nuxt-ui-templates/dashboard-vue/tree/' + 'b'.repeat(40)] })
    expect(summary.source).toBe(`https://github.com/bx-shef/b24-ui-template-dashboard-vue/tree/${sha}`)
    expect(summary.readme).toBe(`https://github.com/bx-shef/b24-ui-template-dashboard-vue/blob/${sha}/README.md`)
    expect(summary.revision).toBe(sha)
    expect(summary.upstream).toEqual(['https://github.com/nuxt-ui-templates/dashboard-vue/tree/' + 'b'.repeat(40)])
    // Не SHA — не ревизия: ссылка не строится на мусор
    expect(templateSummary({ ...items[1]!, revision: 'main' }).source).toBe('https://github.com/bx-shef/b24-ui-template-dashboard-vue')
  })

  it('промпт подбора — по-русски: задача, фреймворк, демо, репозиторий, README, адаптация', () => {
    const text = templatePrompt('акционная посадочная мебельной мастерской', items)
    expect(text.startsWith('Подбери шаблон для задачи «акционная посадочная мебельной мастерской» по опубликованному каталогу')).toBe(true)
    expect(text).toContain('Укажи фреймворк, ссылку на демо, исходники на ревизии демо (`source`) и README.')
    expect(text).toContain('Если точного совпадения нет')
    expect(text).toContain('объясни, что потребуется адаптировать')
    expect(text).not.toMatch(/Guide me|Pick the closest/)
    expect(text).toContain('#readme')
    expect(text).not.toContain('другом фреймворке —')
    for (const rule of ADAPTATION_RULES) expect(text).toContain(rule)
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
      'docs/server/mcp/prompts/b24-ui-setup-project-with-template.ts',
      'docs/server/mcp/prompts/b24-ui-plan-template-adaptation.ts',
      'docs/server/mcp/prompts/b24-ui-plan-mock-template.ts'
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
      'docs/server/mcp/prompts/b24-ui-setup-project-with-template.ts',
      'docs/server/mcp/prompts/b24-ui-plan-template-adaptation.ts',
      'docs/server/mcp/prompts/b24-ui-plan-mock-template.ts'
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
    const namedPrompts = [...text.matchAll(/b24-ui-(?:setup|find|implement|plan)-[a-z-]*[a-z]/g)].map(match => match[0])
    expect(namedResources).toContain('resource://bitrix24-ui/templates')
    expect(namedPrompts).toContain('b24-ui-setup-project-with-template')
    expect(namedPrompts).toContain('b24-ui-plan-template-adaptation')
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

describe('MCP: план адаптации шаблона (решение владельца 02.12.2026)', () => {
  const sha = 'c'.repeat(40)
  const catalog = [
    { id: 'chat', title: 'Chat', framework: 'nuxt', description: 'c', repository: 'bx-shef/b24-ui-template-chat', revision: sha, links: [{ label: 'Открыть демо', to: 'https://chat.templates.bx-shef.by/' }] }
  ]

  it('шаблон целиком, исходники на ревизии демо, проверка версии и компонентов, серверная часть сохраняется', () => {
    const text = templateAdaptationPrompt('chat', 'чат поддержки интернет-магазина', catalog)
    expect(text).toContain('«Chat» (Nuxt)')
    expect(text).toContain(`https://github.com/bx-shef/b24-ui-template-chat/tree/${sha}`)
    expect(text).toContain('Сценарий: "чат поддержки интернет-магазина"')
    expect(text).toContain('npm view @bxshefby/b24ui-nuxt version')
    expect(text).toContain('b24-ui-search-components')
    expect(text).toMatch(/Серверные функции, авторизацию, базу данных и AI-провайдера сохраняй/)
    expect(text).toContain('https://b24-js-sdk.bx-shef.by/docs/examples/mock-then-portal')
  })

  it('тестовые данные — приём, а не обязательный этап', () => {
    const text = templateAdaptationPrompt('chat', 'x', catalog)
    expect(text).toContain('Тестовые данные — допустимый приём, а не обязательный этап')
    expect(text).not.toMatch(/Сначала[^.\n]*(?:локальн|тестов)/i)
    expect(text).not.toMatch(/запускается без портала, ключей и SDK/)
  })

  it('незнакомый id — честный отказ со списком точных id, без подбора похожего', () => {
    const text = templateAdaptationPrompt('crm', 'x', catalog)
    expect(text).toContain('Шаблона "crm" нет в опубликованном каталоге')
    expect(text).toContain('Точные id: chat')
  })

  it('новое имя и устаревший алиас отдают один и тот же план', () => {
    const plan = read('docs/server/mcp/prompts/b24-ui-plan-template-adaptation.ts')
    const alias = read('docs/server/mcp/prompts/b24-ui-plan-mock-template.ts')
    const body = (source: string) => source.slice(source.indexOf('inputSchema'))
    expect(body(alias)).toBe(body(plan))
    expect(alias).toMatch(/title: '[^']*\(устарело\)'/)
    expect(alias).toContain('b24-ui-plan-template-adaptation')
  })
})
