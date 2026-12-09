import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parse } from 'yaml'
import { AI_SOURCES, SKILL_INSTALL, VIBECODING_PATH, buildStartPrompt, vibeTemplates } from '../../docs/shared/vibecoding'
import { ADAPTATION_RULES } from '../../docs/shared/templates'
import { COMPONENT_RULE, MCP_NAMES, SKILL_RULE } from '../../docs/shared/templateStart'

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

/**
 * Ревизии демо из каталога — публичные SHA коммитов, не секреты. Вырезаются только ровно они
 * и только в адресе исходников GitHub, в команде `git checkout` и в строке «опубликованная ревизия»
 * задачи агенту (#254), чтобы проверка секретов не ослабла для остального текста.
 */
const REVISIONS = (templates.items as { revision?: string }[]).map(item => item.revision).filter(Boolean) as string[]
function withoutRevisions(text: string): string {
  return REVISIONS.reduce((acc, sha) => acc
    .replace(new RegExp(`(https://github\\.com/[\\w.-]+/[\\w.-]+/(?:tree|blob)/)${sha}`, 'g'), '$1<revision>')
    .replace(new RegExp(`^(git checkout |- опубликованная ревизия: )${sha}`, 'gm'), '$1<revision>'), text)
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
  it('блоки: шаблон, агент, адаптация шаблона, промпт, портал (решение владельца 02.12.2026)', () => {
    expect(vibecoding.sections.map((section: { id: string }) => section.id)).toEqual(['template', 'agent', 'adapt', 'prompt', 'portal'])
  })

  it('Mock First не обязателен: тестовые данные — приём, рецепт SDK — вариант', () => {
    const text = read('docs/content/vibecoding.yml')
    expect(text).not.toMatch(/Сначала\s*—\s*интерфейс на тестовых данных/i)
    expect(text).not.toMatch(/собирает интерфейс на тестовых данных/i)
    expect(text).toContain('Тестовые данные — допустимый приём')
    const adapt = vibecoding.sections.find((section: { id: string }) => section.id === 'adapt')
    expect(adapt.description).toMatch(/серверные функции, авторизацию, базу данных и AI-провайдера/)
    const recipe = vibecoding.sections.flatMap((section: { items?: { links?: { to: string }[] }[] }) => section.items ?? [])
      .flatMap((item: { links?: { to: string }[] }) => item.links ?? [])
      .find((link: { to: string }) => link.to === 'https://b24-js-sdk.bx-shef.by/docs/examples/mock-then-portal')
    expect(recipe).toBeDefined()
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
    const template = vibeTemplates(templates.items).find(item => item.framework === 'vue')
    const text = buildStartPrompt('vue', template)
    expect(text).toContain('Vue 3')
    expect(text).toContain(`«${template!.title}»`)
    expect(text).toContain(template!.repo!)
    // Исходники — на ревизии демо, не голый main
    expect(template!.repo).toMatch(/\/tree\/[0-9a-f]{40}$/)
    expect(text).toContain(template!.readme!)
    expect(text).toContain(AI_SOURCES.uiMcp)
    expect(text).toContain(AI_SOURCES.sdkMcp)
    expect(buildStartPrompt('nuxt')).not.toContain('шаблон «')
    expect(buildStartPrompt('nuxt')).toContain('b24-ui-list-templates')
    expect(page).toContain('@click="copy(prompt)"')
  })

  it('промпт: шаблон целиком, версия и компоненты проверяются, серверная часть сохраняется, тестовые данные не обязательны', () => {
    for (const item of [null, ...vibeTemplates(templates.items)]) {
      const text = buildStartPrompt(item?.framework ?? 'nuxt', item)
      for (const rule of ADAPTATION_RULES) expect(text).toContain(rule)
      expect(text).not.toMatch(/Сначала интерфейс на тестовых данных/)
      expect(text).not.toMatch(/Когда интерфейс готов, подключи портал/)
    }
  })

  it('промпт без шаблона: установка навыка, компонент на каждый элемент, путь без шаблона, работа без человека', () => {
    for (const framework of ['nuxt', 'vue'] as const) {
      const text = buildStartPrompt(framework)
      expect(text).toContain(SKILL_INSTALL)
      expect(text).toContain(framework === 'vue' ? AI_SOURCES.installVue : AI_SOURCES.installNuxt)
      expect(text).toMatch(/Для каждого элемента интерфейса[^\n]*b24-ui-search-components/)
      expect(text).toContain('b24-ui-get-component (параметр componentName)')
      expect(text).toMatch(/b24-ui-find-component-for-usecase[^\n]*промпты, а не инструменты/)
      expect(text).toContain('если работаешь без человека')
      // Нумерация правил сплошная
      const numbers = [...text.matchAll(/^(\d+)\. /gm)].map(m => Number(m[1]))
      const restart = numbers.indexOf(1, 1)
      expect(restart).toBeGreaterThan(0)
      const rules = numbers.slice(0, restart)
      expect(rules).toEqual(rules.map((_, i) => i + 1))
    }
    // Команда — та же, что на странице «Навыки»
    expect(read('docs/content/docs/1.getting-started/7.ai/3.skills.md')).toContain(SKILL_INSTALL)
    // Названные инструменты и промпты есть на сервере MCP
    for (const tool of MCP_NAMES.tools) expect(existsSync(resolve(__dirname, '../..', `docs/server/mcp/tools/${tool}.ts`)), tool).toBe(true)
    for (const prompt of MCP_NAMES.prompts) expect(existsSync(resolve(__dirname, '../..', `docs/server/mcp/prompts/${prompt}.ts`)), prompt).toBe(true)
    const named = [...buildStartPrompt('nuxt').matchAll(/b24-ui-[a-z-]+/g)].map(m => m[0])
    for (const name of named) expect([...MCP_NAMES.tools, ...MCP_NAMES.prompts, 'b24-ui-nuxt'], name).toContain(name)
  })

  it('промпт с шаблоном: те же правила навыка и компонента', () => {
    for (const item of vibeTemplates(templates.items)) {
      const text = buildStartPrompt(item.framework, item)
      expect(text).toContain(SKILL_RULE)
      expect(text).toContain(COMPONENT_RULE)
      expect(text).toContain('если работаешь без человека')
    }
  })

  it('на странице нет ничего похожего на токены', () => {
    const texts = [
      read('docs/content/vibecoding.yml'),
      page,
      buildStartPrompt('nuxt'),
      ...vibeTemplates(templates.items).map(item => buildStartPrompt(item.framework, item))
    ]
    for (const text of texts) {
      expect(secretsIn(withoutRevisions(text))).toEqual([])
    }
  })

  it('проверка секретов срабатывает', () => {
    expect(secretsIn('key sk-abcdefghijklmnop')).toHaveLength(1)
    expect(secretsIn('ghp_abcdefghijklmnopqrst')).toHaveLength(1)
    expect(secretsIn('k32t88gf3azpmwv3')).toEqual([])
    expect(secretsIn('https://x.bitrix24.by/rest/1/k32t88gf3azpmwv3')).toHaveLength(1)
    expect(secretsIn('0123456789abcdef0123456789abcdef')).toHaveLength(1)
    expect(secretsIn('eyJ0eXBlIjoiaHR0cCIsInVybCI6Imh0dHBzOi8vYjI0')).toHaveLength(1)
    // Ревизия вырезается только в адресе исходников и только своя
    const sha = REVISIONS[0]!
    expect(secretsIn(withoutRevisions(`https://github.com/bx-shef/x/tree/${sha}`))).toEqual([])
    expect(secretsIn(withoutRevisions(`token ${sha}`))).not.toEqual([])
    expect(secretsIn(withoutRevisions(`git checkout ${sha}`))).toEqual([])
    expect(secretsIn(withoutRevisions(`echo git checkout ${sha}`))).not.toEqual([])
    expect(secretsIn(withoutRevisions(`https://github.com/bx-shef/x/tree/${'f'.repeat(40)}`))).not.toEqual([])
  })
})
