import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { templateDeploy } from '../../docs/shared/templateDeploy'
import type { TemplateDeploy } from '../../docs/shared/templateDeploy'
import { filterTemplates, findTemplate, setupProjectPrompt, templateAdaptationPrompt, templateSummary } from '../../docs/server/utils/templates'
import { templateTask } from '../../docs/shared/templateStart'
import { buildStartPrompt, vibeTemplates } from '../../docs/shared/vibecoding'
import type { TemplateItem } from '../../docs/shared/vibecoding'

type Item = TemplateItem & { id: string, deploy: TemplateDeploy }
const items: Item[] = parse(readFileSync('docs/content/templates.yml', 'utf8')).items

describe('Вайбкод из каталога и MCP', () => {
  it('одна версия Action на весь каталог', () => {
    expect(items).toHaveLength(11)
    expect(new Set(items.map(item => item.deploy.vibecode.action)).size).toBe(1)
  })

  it.each(items)('$id сохраняет профиль от записи каталога до команды запуска', (item) => {
    const { id, framework, deploy } = item
    expect(templateDeploy.parse(deploy)).toEqual(deploy)
    const { sha, action, catalog, checks } = deploy.vibecode
    const list = filterTemplates(items, framework.toUpperCase())
    expect(findTemplate(list, id)?.deploy).toEqual(deploy)
    expect(templateSummary(item).deploy).toEqual(deploy)
    expect(catalog.runtime).toBe(['starter-vue', 'dashboard-vue'].includes(id) ? 'static' : 'node24')
    if (id === 'landing') expect(checks).toContain('/offers')
    if (id.startsWith('chat')) {
      expect(checks.some(path => path.startsWith('/api/'))).toBe(true)
      expect(deploy.vibecode.serverEnv).toContain('CHAT_API_KEY')
    }
    const task = templateTask(item, { path: 'vibecode' })
    expect(setupProjectPrompt({ templateId: id, environment: 'vibecode' }, items)).toBe(task)
    const prompt = buildStartPrompt(framework, vibeTemplates([item])[0])
    for (const text of [task, prompt, templateAdaptationPrompt(id, 'план', items)]) {
      expect(text).toContain(`main@${sha}`)
      expect(text).toContain(`uses: ${action}`)
      expect(text).toContain(JSON.stringify({ catalog }))
      if (deploy.vibecode.prepare) expect(text).toContain(deploy.vibecode.prepare)
      expect(text).toContain('npm ci && npm run build')
      expect(text).toContain('deploy: "false"')
    }
    expect(templateTask(item, { path: 'local' })).not.toContain(action)
  })

  it('отклоняет пропуски, потерю серверной части, секреты и чужие подтверждения', () => {
    const p = findTemplate(items, 'chat-vue')!.deploy.vibecode
    const web = findTemplate(items, 'starter-vue')!.deploy.vibecode.catalog
    const valid = (patch: Partial<Record<keyof typeof p, unknown>>) =>
      templateDeploy.safeParse({ vibecode: { ...p, ...patch } }).success
    expect(templateDeploy.safeParse({}).success).toBe(false)
    expect(valid({ catalog: web })).toBe(false)
    expect(valid({ catalog: { ...web, start: 'node server/index.mjs' }, serverEnv: [] })).toBe(false)
    expect(valid({ catalog: { ...p.catalog, start: undefined } })).toBe(false)
    expect(valid({ catalog: { ...p.catalog, directory: 'vibe-dist' }, prepare: undefined })).toBe(false)
    expect(valid({ serverEnv: ['CHAT_API_KEY=value'] })).toBe(false)
    const proof = { sha: p.sha, url: 'https://github.com/bx-shef/b24-ui/actions/runs/123' }
    expect(valid({ local: proof })).toBe(true)
    expect(valid({ live: proof, sha: '0'.repeat(40) })).toBe(false)
    expect(valid({ local: proof, sha: '0'.repeat(40) })).toBe(false)
  })
})
