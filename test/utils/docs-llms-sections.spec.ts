import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { SITE_SECTION_TITLE, localizeLlmsIndex, rawDocLink, rewriteLlmsSections } from '../../docs/server/utils/llms'
import type { LlmsSection } from '../../docs/server/utils/llms'

// llms.txt (bx-shef/b24-ui#302): ссылки ведут на содержимое, а не на заглушку; каталог шаблонов и «Создать с AI» в нём есть.
const site = 'https://b24-ui.bx-shef.by'
const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf-8')

describe('llms.txt: разделы', () => {
  it('страница документации → её Markdown; адрес MCP и страницы вне /docs/ — как есть', () => {
    expect(rawDocLink(`${site}/docs/components/button/`, site)).toBe(`${site}/raw/docs/components/button.md`)
    expect(rawDocLink(`${site}/docs/getting-started/`, site)).toBe(`${site}/raw/docs/getting-started.md`)
    // Вводные страницы разделов (`0.index.md`) — без слэша
    expect(rawDocLink(`${site}/docs/components`, site)).toBe(`${site}/raw/docs/components.md`)
    expect(rawDocLink(`${site}/docs/getting-started`, site)).toBe(`${site}/raw/docs/getting-started.md`)
    expect(rawDocLink(`${site}/docsearch/`, site)).toBe(`${site}/docsearch/`)
    expect(rawDocLink(`${site}/mcp/`, site)).toBe(`${site}/mcp/`)
    expect(rawDocLink(`${site}/templates/`, site)).toBe(`${site}/templates/`)
    expect(rawDocLink('https://other.example/docs/x/', site)).toBe('https://other.example/docs/x/')
  })

  it('раздел MCP Server: адрес не превращается в /raw/mcp.md, «MCP documentation» — Markdown страницы о MCP', () => {
    const sections: LlmsSection[] = [
      { title: 'Компоненты', links: [{ title: 'Button', href: `${site}/docs/components/button/` }] },
      { title: 'Documentation Sets', links: [{ title: 'Full', href: `${site}/llms-full.txt` }] },
      { title: 'MCP Server', links: [{ title: 'Bitrix24 UI', href: `${site}/mcp/` }, { title: 'MCP documentation', href: `${site}/docs/getting-started/ai/mcp/` }] }
    ]
    rewriteLlmsSections(sections, site)
    const links = sections.flatMap(section => section.links.map(link => link.href))
    expect(links).not.toContain(`${site}/raw/mcp.md`)
    expect(links).toContain(`${site}/mcp/`)
    expect(links).toContain(`${site}/raw/docs/getting-started/ai/mcp.md`)
    expect(links).toContain(`${site}/raw/docs/components/button.md`)
    // «Documentation Sets» — последним и без переписывания
    expect(sections.at(-1)!.title).toBe('Documentation Sets')
    expect(sections.at(-1)!.links[0]!.href).toBe(`${site}/llms-full.txt`)
  })

  it('каталог шаблонов и «Создать с AI» — свой раздел, один раз', () => {
    const sections: LlmsSection[] = []
    rewriteLlmsSections(sections, site)
    rewriteLlmsSections(sections, site)
    const own = sections.filter(section => section.title === SITE_SECTION_TITLE)
    expect(own).toHaveLength(1)
    expect(own[0]!.links.map(link => link.href)).toEqual([`${site}/templates/`, `${site}/vibecoding/`])
  })

  it('страницы раздела есть в сайте, MCP ведёт браузер на страницу о подключении, устаревшей заметки нет', () => {
    expect(read('docs/app/pages/templates.vue').length).toBeGreaterThan(0)
    expect(read('docs/app/pages/vibecoding.vue').length).toBeGreaterThan(0)
    const config = read('docs/nuxt.config.ts')
    expect(config).toContain('browserRedirect: \'/docs/getting-started/ai/mcp/\'')
    expect(read('docs/content/docs/1.getting-started/7.ai/1.mcp.md').length).toBeGreaterThan(0)
    expect(config).not.toContain('не включает материалы Bitrix24 UI v2')
    expect(read('docs/server/plugins/llms.ts')).toContain('rewriteLlmsSections(sections,')
  })
})

it('переводит заголовки llms.txt, сохраняя URL и текст ссылок в описаниях', () => {
  const index = '## MCP Server\n- [MCP documentation](/mcp): Notes\n## Documentation Sets\n## Notes'
  expect(localizeLlmsIndex(index)).toBe('## Сервер MCP\n- [Документация MCP](/mcp): Notes\n## Полная документация\n## Примечания')
})
