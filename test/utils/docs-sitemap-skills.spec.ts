import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '../..')
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8')

describe('sitemap.xml lists the site pages outside /docs', () => {
  const route = read('docs/server/routes/sitemap.xml.get.ts')
  const list = route.match(/const SITE_PAGES = \[([^\]]*)\]/)?.[1] ?? ''

  it.each(['/', '/templates/', '/vibecoding/'])('includes %s', (path) => {
    expect(list).toContain(`'${path}'`)
  })

  it('leaves out the noindex form page', () => {
    expect(read('docs/app/pages/dev-request.vue')).toContain('noindex')
    expect(list).not.toContain('dev-request')
  })

  it('every listed page has a page file', () => {
    for (const path of list.match(/'([^']+)'/g)!.map(s => s.slice(1, -1))) {
      const name = path === '/' ? 'index' : path.replace(/\//g, '')
      expect(() => read(`docs/app/pages/${name}.vue`), path).not.toThrow()
    }
  })
})

describe('skills page gives commands that exist', () => {
  // `claude skill add <url>` is not a Claude Code command; the skills CLI is.
  it('has no `claude skill add`', () => {
    expect(read('docs/content/docs/1.getting-started/7.ai/3.skills.md')).not.toMatch(/claude skill add/)
  })

  it('the Claude Code section uses the skills CLI', () => {
    const page = read('docs/content/docs/1.getting-started/7.ai/3.skills.md')
    const section = page.slice(page.indexOf('### Claude Code'), page.indexOf('### Other AI Tools'))
    expect(section).toContain('npx skills add bx-shef/b24-ui --agent claude-code')
  })
})

// Витрина убрана (решение владельца 09.12.2026): страницы, коллекции и пункта в карте сайта нет, старый адрес — 301 на главную.
describe('docs: /showcase/ removed', () => {
  it('has no page, collection or sitemap entry, and redirects to /', () => {
    expect(existsSync(resolve(root, 'docs/app/pages/showcase.vue'))).toBe(false)
    expect(existsSync(resolve(root, 'docs/content/showcase.yml'))).toBe(false)
    expect(read('docs/content.config.ts')).not.toMatch(/showcase/)
    expect(read('docs/server/routes/sitemap.xml.get.ts')).not.toMatch(/showcase/)
    expect(read('docs/nuxt.config.ts')).toMatch(/'\/showcase\/': \{ redirect: \{ to: '\/', statusCode: 301 \}/)
  })
})
