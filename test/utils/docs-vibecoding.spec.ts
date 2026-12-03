import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parse } from 'yaml'
import { AI_SOURCES, VIBECODING_PATH, buildStartPrompt, vibeTemplates } from '../../docs/shared/vibecoding'

// Единая точка входа «AI» на главной и страница /vibecoding/ (bx-shef/b24-ui#193).
const read = (file: string) => readFileSync(resolve(__dirname, '../..', file), 'utf8')

const index = parse(read('docs/content/index.yml'))
const vibecoding = parse(read('docs/content/vibecoding.yml'))
const templates = parse(read('docs/content/templates.yml'))
const hero = read('docs/app/components/home/HomeHero.vue')
const homeAi = read('docs/app/components/home/HomeAi.vue')
const page = read('docs/app/pages/vibecoding.vue')

/** Похоже на настоящий секрет: ключи OpenAI/GitHub/Slack, длинный hex, длинная base64-строка. */
const SECRET_LIKE = [
  /\bsk-[\w-]{8,}/,
  /\bgh[pousr]_[A-Za-z0-9]{10,}/,
  /\bxox[abpr]-[A-Za-z0-9-]{10,}/,
  /\bvibe_(?:api|app)_[A-Za-z0-9]{6,}/,
  /\b[a-f0-9]{32,}\b/i,
  /[A-Z0-9+/]{40,}={0,2}/i,
  /\/rest\/\d+\/[a-z0-9]{8,}/i
]

function secretsIn(text: string): string[] {
  return SECRET_LIKE.flatMap(re => text.match(re) ?? [])
}

describe('главная: вход для AI', () => {
  it('в первом экране есть «Создать приложение с AI» → /vibecoding/', () => {
    const link = index.hero.links.find((item: { label: string }) => item.label === 'Создать приложение с AI')
    expect(link?.to).toBe(VIBECODING_PATH)
    expect(VIBECODING_PATH).toBe('/vibecoding/')
  })

  it('«Создать приложение с AI» — главная кнопка первого экрана, как на b24-js-sdk и b24-icons (#193)', () => {
    // На соседних сайтах семейства кнопка залита основным цветом (air-primary), остальные — вторичные.
    // Серая air-secondary делала сценарий AI на сайте UI менее заметным, чем у соседей.
    const links = index.hero.links as { label: string, color?: string }[]
    expect(links.find(item => item.label === 'Создать приложение с AI')?.color).toBe('air-primary')
    expect(links.filter(item => item.color === 'air-primary').map(item => item.label)).toEqual(['Создать приложение с AI'])
  })

  it('«Спросить AI» открывает чат и не ведёт на /vibecoding/', () => {
    const ask = hero.match(/<B24Button[^>]*label="Спросить AI"[^>]*>/)?.[0]
    expect(ask).toContain('@click="chatOpen = true"')
    expect(ask).not.toMatch(/\bto=/)
    const askLink = index.hero.links.find((item: { label: string }) => /Спросить/.test(item.label))
    expect(askLink).toBeUndefined()
  })

  it('«Для AI» — три пути: вопрос (чат), агент (MCP + навыки), создание (/vibecoding/)', () => {
    const paths = [...homeAi.matchAll(/data-ai-path="(\w+)"/g)].map(match => match[1])
    expect(paths).toEqual(['ask', 'agent', 'create'])
    const card = (name: string) => homeAi.split(`data-ai-path="${name}"`)[1]!.split('</B24Card>')[0]!
    expect(card('ask')).toContain('@click="chatOpen = true"')
    expect(card('ask')).not.toContain('VIBECODING_PATH')
    expect(card('agent')).toContain('/docs/getting-started/ai/mcp/')
    expect(card('agent')).toContain('/docs/getting-started/ai/skills/')
    expect(card('create')).toContain(':to="VIBECODING_PATH"')
    expect(card('create')).not.toContain('chatOpen')
  })

  it('llms.txt — индекс документации, llms-full.txt — полный текст', () => {
    expect(homeAi).toMatch(/href="\/llms\.txt"[^>]*>llms\.txt<\/a>\s*— индекс документации/)
    expect(homeAi).toMatch(/href="\/llms-full\.txt"[^>]*>llms-full\.txt<\/a>\s*— полный текст/)
    expect(homeAi).not.toMatch(/llms\.txt[^\n]*вся документация/i)
  })

  it('«Для AI» стоит сразу после первого экрана', () => {
    const order = [...read('docs/app/pages/index.vue').matchAll(/<(Home\w+)/g)].map(match => match[1])
    expect(order.slice(0, 2)).toEqual(['HomeHero', 'HomeAi'])
  })

  it('пункт «Создать с AI» в шапке и в мобильном меню', () => {
    const header = read('docs/app/composables/useHeader.ts')
    expect(header.match(/label: 'Создать с AI',\s*to: VIBECODING_PATH/g)).toHaveLength(2)
  })
})

describe('/vibecoding/', () => {
  it('блоки по #193: шаблон, агент, тестовые данные, промпт, портал', () => {
    expect(vibecoding.sections.map((section: { id: string }) => section.id)).toEqual(['template', 'agent', 'mock', 'prompt', 'portal'])
  })

  it('шаблоны — из коллекции templates, не из страницы', () => {
    expect(page).toContain('queryCollection(\'templates\')')
    const list = vibeTemplates(templates.items)
    expect(list).toHaveLength(templates.items.length)
    for (const item of list) {
      expect(item.repo).toMatch(/^https:\/\/github\.com\//)
    }
    expect(new Set(list.map(item => item.id)).size).toBe(list.length)
  })

  it('команды MCP и навыков — те же, что на страницах «MCP-сервер» и «Навыки»', () => {
    const mcp = read('docs/content/docs/1.getting-started/7.ai/1.mcp.md')
    const skills = read('docs/content/docs/1.getting-started/7.ai/3.skills.md')
    const claude = vibecoding.sections.find((section: { id: string }) => section.id === 'agent').items[0].code as string
    expect(mcp).toContain(claude.split('\n')[0])
    expect(claude.split('\n')[0]).toBe(`claude mcp add --transport http b24-ui ${AI_SOURCES.uiMcp}`)
    // Команда сервера SDK — со страницы «MCP-сервер» сайта SDK; адрес совпадает с разделом «JS SDK» здесь
    expect(mcp).toContain(AI_SOURCES.sdkMcp)
    expect(skills).toContain('npx skills add bx-shef/b24-ui --agent claude-code')
    expect(claude).toContain('npx skills add bx-shef/b24-ui --agent claude-code')
  })

  it('промпт: фреймворк, шаблон и адреса MCP; копируется одной кнопкой', () => {
    const [template] = vibeTemplates(templates.items)
    const text = buildStartPrompt('vue', template)
    expect(text).toContain('Vue 3')
    expect(text).toContain(`«${template!.title}»`)
    expect(text).toContain(template!.repo!)
    expect(text).toContain(AI_SOURCES.uiMcp)
    expect(text).toContain(AI_SOURCES.sdkMcp)
    expect(buildStartPrompt('nuxt')).not.toContain('шаблон «')
    expect(page).toContain('@click="copy(prompt)"')
  })

  it('на странице нет ничего похожего на токены', () => {
    const texts = [
      read('docs/content/vibecoding.yml'),
      page,
      buildStartPrompt('nuxt'),
      ...vibeTemplates(templates.items).map(item => buildStartPrompt(item.framework, item))
    ]
    for (const text of texts) {
      expect(secretsIn(text)).toEqual([])
    }
  })

  it('проверка секретов срабатывает', () => {
    expect(secretsIn('key sk-abcdefghijklmnop')).toHaveLength(1)
    expect(secretsIn('ghp_abcdefghijklmnopqrst')).toHaveLength(1)
    expect(secretsIn('k32t88gf3azpmwv3')).toEqual([])
    expect(secretsIn('https://x.bitrix24.by/rest/1/k32t88gf3azpmwv3')).toHaveLength(1)
    expect(secretsIn('0123456789abcdef0123456789abcdef')).toHaveLength(1)
    expect(secretsIn('eyJ0eXBlIjoiaHR0cCIsInVybCI6Imh0dHBzOi8vYjI0')).toHaveLength(1)
  })
})
