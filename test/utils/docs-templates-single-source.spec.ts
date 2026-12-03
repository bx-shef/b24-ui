import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { globSync } from 'tinyglobby'
import { parse } from 'yaml'

/**
 * Один источник шаблонов (решение владельца 02.12.2026, bx-shef/b24-ui#193): каталог /templates/,
 * генератор промпта /vibecoding/, MCP (`b24-ui-list-templates`, `b24-ui-get-template`, ресурс, промпты)
 * и навык b24-ui-nuxt берут шаблоны только из docs/content/templates.yml через docs/shared/templates.ts
 * (для MCP — реэкспорт docs/server/utils/templates.ts).
 *
 * Тест краснеет, если где-то в сайте, MCP или навыке появился свой список шаблонов, если код шаблона
 * назван где-то, а в каталоге его нет, или если списки деплоя демо разошлись с каталогом.
 */

const root = process.cwd()
const read = (path: string) => readFileSync(resolve(root, path), 'utf-8')

interface Item { id: string, repository: string, revision?: string, links: { label: string, to: string }[] }
const items = (parse(read('docs/content/templates.yml')) as { items: Item[] }).items
const ids = items.map(item => item.id)
const idSet = new Set(ids)

/** Код шаблона как отдельное слово: «chat» не совпадёт с «chatOpen» или «b24-ui-chat-…». */
function namedIds(text: string): string[] {
  return ids.filter(id => new RegExp(`(?<![\\w-])${id}(?![\\w-])`).test(text))
}

/** Коды шаблонов, которые выглядят как коды шаблонов (`*-vue`, `b24-ui-template-*`), — для проверки «нет в каталоге». */
function templateLikeIds(text: string): string[] {
  return [
    ...[...text.matchAll(/b24-ui-template-([a-z0-9-]+)/g)].map(match => match[1]!),
    ...[...text.matchAll(/['"`«]([a-z0-9]+-vue)['"`»]/g)].map(match => match[1]!)
  ]
}

const CONSUMERS = globSync([
  'docs/app/**/*.{vue,ts}',
  'docs/server/**/*.ts',
  'docs/shared/**/*.ts',
  'docs/modules/**/*.ts',
  'docs/content/*.yml',
  'docs/content/docs/1.getting-started/7.ai/**/*.md',
  'skills/**/*.md'
], { cwd: root, ignore: ['docs/content/templates.yml', 'docs/app/components/content/examples/**'] })

describe('шаблоны: один источник — docs/content/templates.yml', () => {
  it('потребители найдены (проверка не пустая)', () => {
    expect(CONSUMERS).toContain('docs/shared/vibecoding.ts')
    expect(CONSUMERS).toContain('docs/server/mcp/tools/b24-ui-list-templates.ts')
    expect(CONSUMERS).toContain('skills/b24-ui-nuxt/SKILL.md')
    expect(ids.length).toBeGreaterThan(5)
  })

  it.each(CONSUMERS)('%s: нет своего списка шаблонов', (file) => {
    const text = read(file)
    // Пример в описании инструмента — один код; два и больше кодов вариантов Vue
    // или три и больше составных кодов — это уже второй список.
    const vue = new Set(namedIds(text).filter(id => id.endsWith('-vue')))
    expect(vue.size, `${file}: коды Vue-вариантов перечислены списком: ${[...vue].join(', ')}`).toBeLessThan(2)
    const named = new Set(templateLikeIds(text).concat(namedIds(text).filter(id => id.includes('-'))))
    expect(named.size, `${file}: перечислены коды шаблонов ${[...named].join(', ')}`).toBeLessThan(3)
  })

  it.each(CONSUMERS)('%s: названные коды шаблонов есть в каталоге', (file) => {
    const unknown = templateLikeIds(read(file)).filter(id => id !== '{id}' && !idSet.has(id))
    expect(unknown, file).toEqual([])
  })

  it('проверка списка срабатывает на втором списке', () => {
    const second = `const TEMPLATES = ['starter', 'starter-vue', 'dashboard-vue', 'chat-vue']`
    expect(new Set(namedIds(second).filter(id => id.endsWith('-vue'))).size).toBe(3)
    expect(templateLikeIds('see bx-shef/b24-ui-template-crm and "crm-vue"')).toEqual(['crm', 'crm-vue'])
  })

  it('страницы и MCP читают коллекцию templates, а ссылки строит общий код', () => {
    expect(read('docs/app/pages/templates.vue')).toContain('queryCollection(\'templates\')')
    expect(read('docs/app/pages/vibecoding.vue')).toContain('queryCollection(\'templates\')')
    expect(read('docs/shared/vibecoding.ts')).toMatch(/from '\.\/templates'/)
    expect(read('docs/shared/vibecoding.ts')).not.toMatch(/https:\/\/github\.com\/\$\{/)
    expect(read('docs/server/utils/templates.ts')).toMatch(/from '\.\.\/\.\.\/shared\/templates'/)
    for (const file of globSync('docs/server/mcp/**/*template*.ts', { cwd: root })) {
      const source = read(file)
      expect(source, file).toContain('queryCollection(event, \'templates\')')
    }
  })

  it('списки деплоя демо совпадают с каталогом по кодам', () => {
    const fromBash = (file: string) => read(file).match(/^sites=\(([^)]*)\)/m)?.[1]?.trim().split(/\s+/) ?? []
    const fromMatrix = read('.github/workflows/template-images.yml').match(/site: \[([^\]]+)\]/)?.[1]?.split(',').map(entry => entry.trim()) ?? []
    for (const list of [fromBash('deploy/templates/install-server.sh'), fromBash('deploy/templates/update-server.sh'), fromMatrix]) {
      expect([...list].sort()).toEqual([...ids].sort())
    }
  })
})

describe('шаблоны: исходники и демо — одна ревизия', () => {
  it.each(ids)('%s: «Исходный код» ведёт на ревизию демо, а не на голый main', (id) => {
    const item = items.find(entry => entry.id === id)!
    expect(item.revision).toMatch(/^[0-9a-f]{40}$/)
    const github = item.links.filter(link => link.to.startsWith('https://github.com/'))
    expect(github.length).toBeGreaterThan(0)
    for (const link of github) {
      expect(link.to).toBe(`https://github.com/${item.repository}/tree/${item.revision}`)
    }
  })

  // Манифест сборки демо (SHA исходников каждого образа) живёт в ветке staging/mock-first-templates-116;
  // как только он есть в дереве, ревизии каталога обязаны с ним совпадать.
  const manifest = resolve(root, 'deploy/templates/sources.json')
  it.skipIf(!existsSync(manifest))('ревизии каталога совпадают с deploy/templates/sources.json', () => {
    const sources = JSON.parse(readFileSync(manifest, 'utf-8')) as Record<string, string>
    expect(Object.keys(sources).sort()).toEqual([...ids].sort())
    for (const item of items) {
      expect(item.revision, item.id).toBe(sources[item.id])
    }
  })
})
