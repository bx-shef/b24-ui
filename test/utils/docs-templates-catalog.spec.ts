import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { parse } from 'yaml'
import { filterTemplates, findTemplate } from '../../docs/server/utils/templates'
import { vibeTemplates } from '../../docs/shared/vibecoding'

/**
 * Каталог шаблонов (bx-shef/b24-ui#202; решение владельца 02.12.2026 — переносы nuxt-ui-templates 1:1): docs/content/templates.yml — один источник
 * для /templates/, /vibecoding/ и MCP. Код шаблонов — в bx-shef/b24-ui-template-{id}.
 */

const root = process.cwd()
const read = (path: string) => readFileSync(resolve(root, path), 'utf-8')

interface Link { label: string, to: string, target?: string }
type Item = {
  id: string
  title: string
  framework: 'nuxt' | 'vue'
  description: string
  repository: string
  revision: string
  image: string
  sources: string[]
  links: Link[]
}

const catalog = parse(read('docs/content/templates.yml')) as { items: Item[] }
const items = catalog.items

const IDS = ['starter', 'starter-vue', 'dashboard', 'dashboard-vue', 'docs', 'landing', 'saas', 'chat', 'chat-vue', 'calendar', 'editor']

describe('каталог шаблонов', () => {
  it('ровно 11 бизнес-шаблонов, коды уникальны и по порядку', () => {
    expect(items.map(item => item.id)).toEqual(IDS)
  })

  it('прежних карточек bitrix24.github.io и общих шаблонов без кода нет', () => {
    const text = read('docs/content/templates.yml')
    expect(text).not.toContain('bitrix24.github.io')
    expect(text).not.toContain('vercel.com')
  })

  it.each(IDS)('%s: репозиторий, демо, исходники, превью и атрибуция', (id) => {
    const item = items.find(entry => entry.id === id)!
    expect(item.repository).toBe(`bx-shef/b24-ui-template-${id}`)
    expect(item.framework).toBe(id.endsWith('-vue') ? 'vue' : 'nuxt')
    expect(item.description.length).toBeGreaterThan(20)

    const demo = `https://${id}.templates.bx-shef.by/`
    expect(item.links[0]!.to).toBe(demo)
    // Исходный код — на ревизии, из которой собрано демо, а не голый main
    expect(item.revision).toMatch(/^[0-9a-f]{40}$/)
    expect(item.links.map(link => link.to)).toContain(`https://github.com/bx-shef/b24-ui-template-${id}/tree/${item.revision}`)
    expect(item.links.map(link => link.to)).not.toContain(`https://github.com/bx-shef/b24-ui-template-${id}`)
    for (const link of item.links) {
      expect(link.label.trim()).not.toBe('')
      expect(link.to).toMatch(/^https:\/\//)
      expect(link.target).toBe('_blank')
    }

    expect(item.image).toBe(`/assets/templates/business/${id}.webp`)
    expect(existsSync(resolve(root, 'docs/public', `.${item.image}`)), item.image).toBe(true)

    expect(item.sources.length).toBeGreaterThan(0)
    for (const source of item.sources) {
      expect(source).toMatch(/^https:\/\/github\.com\/(nuxt-ui-templates|bitrix24)\/[\w.-]+\/tree\/[0-9a-f]{40}$/)
    }
  })

  it('у Landing четыре демо: продукт, проект кухни, акция на монтаж и ремонт комнаты', () => {
    const landing = items.find(item => item.id === 'landing')!
    const demos = landing.links.filter(link => link.to.includes('templates.bx-shef.by'))
    expect(demos.map(link => link.to)).toEqual([
      'https://landing.templates.bx-shef.by/',
      'https://landing.templates.bx-shef.by/project',
      'https://landing.templates.bx-shef.by/offers',
      'https://landing.templates.bx-shef.by/renovation'
    ])
    expect(demos.map(link => link.label)).toEqual(['Демо: главная продукта', 'Демо: проект кухни', 'Демо: акция на монтаж', 'Демо: ремонт комнаты'])
  })

  it('Vue — три шаблона, Nuxt — восемь (тот же фильтр, что у MCP)', () => {
    expect(filterTemplates(items, 'vue').map(item => item.id)).toEqual(['starter-vue', 'dashboard-vue', 'chat-vue'])
    expect(filterTemplates(items, 'nuxt')).toHaveLength(8)
    expect(filterTemplates(items, 'VUE')).toHaveLength(3)
  })

  it('MCP находит запись по коду, а Calendar есть только на Nuxt', () => {
    expect(findTemplate(items, 'landing')?.repository).toBe('bx-shef/b24-ui-template-landing')
    expect(findTemplate(items, 'dashboard-vue')?.framework).toBe('vue')
    expect(findTemplate(items, 'Dashboard', 'vue')?.id).toBe('dashboard-vue')
    expect(findTemplate(items, 'calendar', 'vue')).toBeUndefined()
    expect(findTemplate(items, 'calendar')?.framework).toBe('nuxt')
  })

  it('в business/ есть ровно одна светлая и одна тёмная обложка каждого шаблона', async () => {
    const { glob } = await import('tinyglobby')
    const files = await glob('*', { cwd: resolve(root, 'docs/public/assets/templates/business') })
    const pairs = IDS.flatMap(id => [`${id}.webp`, `${id}-dark.webp`])
    expect(files.sort()).toEqual(pairs.sort())
  })

  it('/vibecoding/ выбирает шаблон по коду и ведёт в его репозиторий и демо', () => {
    const list = vibeTemplates(items)
    expect(list.map(item => item.id)).toEqual(IDS)
    const landing = list.find(item => item.id === 'landing')!
    const revision = items.find(item => item.id === 'landing')!.revision
    expect(landing.repo).toBe(`https://github.com/bx-shef/b24-ui-template-landing/tree/${revision}`)
    expect(landing.readme).toBe(`https://github.com/bx-shef/b24-ui-template-landing/blob/${revision}/README.md`)
    expect(landing.preview).toBe('https://landing.templates.bx-shef.by/')
    expect(list.filter(item => item.framework === 'vue')).toHaveLength(3)
  })

  it('страница берёт превью из `image`, а сборка не снимает демо для таких записей', () => {
    expect(read('docs/app/pages/templates.vue')).toContain('template.image')
    expect(read('docs/modules/templates.ts')).toMatch(/if \(template\.image\) \{\s*continue/)
    expect(read('docs/content.config.ts')).toMatch(/id: z\.string\(\)[\s\S]*?repository:[\s\S]*?image:/)
  })
})
