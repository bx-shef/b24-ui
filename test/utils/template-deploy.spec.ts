import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { parse } from 'yaml'
import { buildCatalog, readProfile } from '../../deploy/docs/vibecode.mjs'
import { templateDeploy } from '../../docs/shared/templateDeploy'
import { filterTemplates, findTemplate, setupProjectPrompt, templateAdaptationPrompt, templateSummary } from '../../docs/server/utils/templates'
import { templateTask } from '../../docs/shared/templateStart'
import { buildStartPrompt, vibeTemplates } from '../../docs/shared/vibecoding'
import type { TemplateItem } from '../../docs/shared/vibecoding'

const text = readFileSync('docs/content/templates.yml', 'utf8')
const sha = 'a'.repeat(40)
const server = { runtime: 'node24', directory: '.output', start: 'node server/index.mjs', healthPath: '/api/health' }
const web = { runtime: 'static', directory: 'dist', healthPath: '/' }
const chat = { site: 'chat-vue', repository: 'bx-shef/b24-ui-template-chat-vue', sha }

async function read(repository: string, revision: string, path: string) {
  expect(revision).toBe(sha)
  const spa = /-(?:starter|dashboard)-vue$/.test(repository)
  if (path === 'docs/VIBECODE.md') return '# Вайбкод'
  if (path === '.github/workflows/vibecode.yml') return JSON.stringify({
    jobs: {
      build: {
        steps: [
          { run: 'npm ci' },
          { run: 'npm run build' },
          { id: 'pack', with: { profile: spa ? 'static' : 'nitro' } }
        ]
      },
      deploy: { steps: [{ with: { deploy: 'true', profile: spa ? 'static' : 'nitro' } }] }
    }
  })
  expect(path).toBe('vibecode.json')
  const site = repository.replace('bx-shef/b24-ui-template-', '')
  const dataDirs = ['chat', 'chat-vue', 'editor'].includes(site) ? [`/opt/data/b24-${site}`] : undefined
  return JSON.stringify(spa ? { static: web } : { nitro: { ...server, dataDirs, ignored: 'private' } })
}

describe('Вайбкод из каталога и MCP', () => {
  it('сверяет main, читает исходный профиль и сохраняет его в задаче по всем шаблонам', async () => {
    const head = vi.fn(() => sha)
    const items: TemplateItem[] = parse(await buildCatalog(text, head, read)).items
    expect(items).toHaveLength(11)
    expect(head).toHaveBeenCalledTimes(items.length)
    for (const item of items) {
      const { framework, deploy } = item
      const id = item.id!
      expect(templateDeploy.parse(deploy)).toEqual(deploy)
      const p = deploy!.vibecode
      expect(p.sha).toBe(sha)
      expect(p).toMatchObject({ install: 'npm ci', build: 'npm run build', port: 3000, archiveRoot: '.' })
      expect(p.config).toBe(`https://github.com/${item.repository}/blob/main/vibecode.json`)
      expect(p).not.toHaveProperty('ignored')
      const list = filterTemplates(items, framework.toUpperCase())
      expect(findTemplate(list, id)?.deploy).toEqual(deploy)
      expect(templateSummary(item).deploy).toEqual(deploy)
      if (id.startsWith('chat')) {
        expect(p.runtime).toBe('node24')
        expect(p.serverEnv).toContain('CHAT_API_KEY')
      }
      const task = templateTask(item, { path: 'vibecode' })
      if (['chat', 'chat-vue', 'editor'].includes(id)) expect(task).toContain(`CHAT_DATA_DIR=/opt/data/b24-${id}`)
      expect(setupProjectPrompt({ templateId: id, environment: 'vibecode' }, items)).toBe(task)
      const prompt = buildStartPrompt(framework, vibeTemplates([item])[0])
      for (const output of [task, prompt, templateAdaptationPrompt(id, 'план', items)]) {
        expect(output).toContain(`main@${sha}`)
        expect(output).toContain('npm ci → npm run build')
        expect(output).toContain('3000')
        expect(output).toContain('STANDALONE')
        expect(output).toContain('GALAXY_APP')
        expect(output).toContain('VIBE_GALAXY_ID')
        expect(output).toContain('VIBE_ENV_JSON')
        expect(output.includes('CHAT_DATA_DIR=/data')).toBe(Boolean(p.profile === 'nitro' && p.dataDirs))
        expect(output).toContain(p.guide)
        expect(output).toContain(p.workflow)
        expect(output).toContain('Run workflow')
        expect(output).not.toContain('private')
      }
      expect(templateTask(item, { path: 'local' })).not.toContain(p.workflow)
    }
  })

  it('не принимает профиль из старого каталога, потерю сервера и подмену команды запуска', async () => {
    const pinned = text.replace('    branch: main', '    branch: main\n    deploy: {}')
    await expect(buildCatalog(pinned, () => sha, read)).rejects.toThrow('не сохраняйте профиль')
    for (const value of [{ static: web }, { nitro: web }, { nitro: server }, { nitro: { ...server, start: 'npm run custom' } }]) {
      await expect(readProfile(chat, async (_repository: string, _revision: string, path: string) => path === 'vibecode.json' ? JSON.stringify(value) : read(chat.repository, sha, path))).rejects.toThrow()
    }
  })

  it('требует подготовку vibe-dist до упаковки и не копирует произвольные команды', async () => {
    const landing = { ...chat, site: 'landing', repository: 'bx-shef/b24-ui-template-landing' }
    const fixture = (command: string) => async (repository: string, revision: string, path: string) => {
      if (path === 'vibecode.json') return JSON.stringify({ nitro: { ...server, directory: 'vibe-dist' } })
      const source = await read(repository, revision, path)
      return source.replace('npm run build', JSON.stringify(command).slice(1, -1))
    }
    await expect(readProfile(landing, fixture('npm run build'))).rejects.toThrow('порядок')
    const profile = await readProfile(landing, fixture('npm run build\necho private\nbash scripts/prepare-vibecode.sh'))
    expect(profile?.vibecode.prepare).toBe('bash scripts/prepare-vibecode.sh')
    expect(JSON.stringify(profile)).not.toContain('private')
  })

  it('сохраняет каталог без неподтверждённой инструкции, если профиля пока нет', async () => {
    expect(await readProfile(chat, async () => null)).toBeNull()
    expect(templateTask({ id: chat.site }, { path: 'vibecode' })).toContain('Профиль Вайбкода в каталоге отсутствует')
  })
})
