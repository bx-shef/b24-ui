import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi } from 'vitest'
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

describe('public template checks', () => {
  it('resolves main once per repository and skips unchanged deployments', async () => {
    const { resolveTemplates, needsUpdate } = await import('../../deploy/templates/sources.mjs')
    const catalog = read('docs/content/templates.yml')
    const calls: string[] = []
    const sha = 'a'.repeat(40)
    const rows = resolveTemplates(catalog, (repo: string) => {
      calls.push(repo)
      return sha
    })
    expect(calls).toEqual(items.map(item => item.repository))
    const live = async (site: string) => ({ template: site, sourceRepository: `bx-shef/b24-ui-template-${site}`, sourceSha: sha, runId: '1', inputs: 'current' })
    await expect(needsUpdate(rows, 'current', live)).resolves.toBe(false)
    await expect(needsUpdate(rows, 'changed', live)).resolves.toBe(true)
    await expect(needsUpdate(rows, 'current', async (site: string) => ({
      ...await live(site), runId: site === rows[0]!.site ? '2' : '1'
    }))).resolves.toBe(true)
    const unavailable = async (site: string) => site === rows[0]!.site ? null : live(site)
    await expect(needsUpdate(rows, 'current', unavailable, false)).resolves.toBe(false)
    await expect(needsUpdate(rows, 'current', unavailable, true)).resolves.toBe(true)
    rows[0]!.sha = 'b'.repeat(40)
    await expect(needsUpdate(rows, 'current', live)).resolves.toBe(true)
  })

  it('rejects a demo URL on another host before deploy', async () => {
    const { templatePublicChecks, templateSources } = await import('../../deploy/templates/sources.mjs')
    const catalog = read('docs/content/templates.yml')
    const modified = catalog.replace('https://landing.templates.bx-shef.by/', 'https://wrong.example/')
    expect(modified).not.toBe(catalog)
    expect(() => templatePublicChecks(modified, templateSources(modified))).toThrow('неверный адрес демо')
  })

  it('follows a redirect on the same origin and stops at a different origin', async () => {
    const { getPublicResponse } = await import('../../deploy/templates/public-response.mjs')
    const origin = 'https://calendar.templates.bx-shef.by'
    const seen: string[] = []
    const request = async (input: URL) => {
      seen.push(input.href)
      if (input.pathname === '/') return new Response(null, { status: 302, headers: { location: '/today' } })
      if (input.pathname === '/today') return new Response('<main>Calendar</main>')
      return new Response(null, { status: 302, headers: { location: 'https://wrong.example/' } })
    }
    expect((await getPublicResponse(origin, origin, { request })).status).toBe(200)
    await expect(getPublicResponse(`${origin}/elsewhere`, origin, { request })).rejects.toThrow('Unexpected origin')
    expect(seen).toEqual([`${origin}/`, `${origin}/today`, `${origin}/elsewhere`])
  })

  it.each([[404, false], [429, true], [503, true]])('reports HTTP %s with a retry decision', async (status, retryable) => {
    const { getPublicResponse } = await import('../../deploy/templates/public-response.mjs')
    const origin = 'https://calendar.templates.bx-shef.by'
    const request = async () => new Response(null, { status })
    await expect(getPublicResponse(`${origin}/today`, origin, { request })).rejects.toMatchObject({
      message: `${origin}/today: HTTP ${status}`,
      retryable
    })
  })

  it('requires HTTPS even when the requested origin matches', async () => {
    const { getPublicResponse } = await import('../../deploy/templates/public-response.mjs')
    const origin = 'http://calendar.example'
    const request = async () => new Response('Unexpected request')
    await expect(getPublicResponse(origin, origin, { request })).rejects.toThrow('Unexpected origin')
  })

  it('retries a failed manifest body and reports malformed JSON separately', async () => {
    const { readPublicJson } = await import('../../deploy/templates/public-response.mjs')
    const url = 'https://calendar.example/template-build.json'
    const failed = new Response()
    vi.spyOn(failed, 'text').mockRejectedValueOnce(new Error('connection closed'))
    await expect(readPublicJson(failed, url)).rejects.toMatchObject({
      message: `${url}: could not read response body: connection closed`,
      retryable: true
    })
    await expect(readPublicJson(new Response('invalid'), url)).rejects.toMatchObject({
      message: `${url}: invalid JSON`,
      retryable: false
    })
    await expect(readPublicJson(Response.json({ sha: 'current' }), url)).resolves.toEqual({ sha: 'current' })
  })
})

interface Item { id: string, repository: string, branch: 'main', uiVersion?: string, links: { label: string, to: string }[] }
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
    for (const list of [fromBash('deploy/templates/install-server.sh'), fromBash('deploy/templates/update-server.sh')]) {
      expect([...list].sort()).toEqual([...ids].sort())
    }
  })
})

describe('шаблоны: источник — main', () => {
  it.each(ids)('%s: «Исходный код» ведёт на main', (id) => {
    const item = items.find(entry => entry.id === id)!
    expect(item.branch).toBe('main')
    const github = item.links.filter(link => link.to.startsWith('https://github.com/'))
    expect(github.length).toBeGreaterThan(0)
    for (const link of github) {
      expect(link.to).toBe(`https://github.com/${item.repository}/tree/main`)
    }
  })

  it('ссылка «Исходный код» в карточке совпадает с templateSourceUrl', async () => {
    const { templateSourceUrl } = await import('../../docs/shared/templates')
    for (const item of items) {
      expect(templateSourceUrl({ ...item }), item.id).toBe(`https://github.com/${item.repository}/tree/main`)
    }
  })
})

/**
 * Сборка демо (bx-shef/b24-ui#226): манифест исходников один — branch в docs/content/templates.yml.
 * Workflow template-images.yml берёт матрицу только из deploy/templates/sources.mjs, клонирует шаблон
 * на разрешённом SHA main и сверяет `/template-build.json` образа. Копий приложений в b24-ui нет.
 */
describe('шаблоны: сборка демо по манифесту каталога', async () => {
  const { templateSources } = await import('../../deploy/templates/sources.mjs') as { templateSources: (text: string) => { site: string, repository: string, branch: string, uiVersion: string }[] }
  const { checkUiVersion, lockedUiVersion } = await import('../../deploy/templates/check-ui-version.mjs') as { checkUiVersion: (uiVersion: string, lockText: string) => string, lockedUiVersion: (lockText: string) => string }
  const catalog = read('docs/content/templates.yml')
  const workflow = read('.github/workflows/template-images.yml')
  const build = read('deploy/templates/build-image.sh')

  it('матрица сборки = каталог: id, repository, branch, uiVersion', () => {
    expect(templateSources(catalog)).toEqual(items.map(item => ({ site: item.id, repository: item.repository, branch: item.branch, uiVersion: item.uiVersion })))
  })

  it('uiVersion сверяется с package-lock.json шаблона на разрешённом SHA main (bx-shef/b24-ui#226)', () => {
    // Шаг workflow после клона шаблона: версия из каталога = версия, которую ставит lock-файл
    const steps = workflow.match(/- &ui-version[\s\S]*?run: (.*)/)
    expect(steps?.[0]).toContain('UI_VERSION: ${{ matrix.uiVersion }}')
    expect(steps?.[1]).toBe('node deploy/templates/check-ui-version.mjs template-source')
    const jobs = (parse(workflow) as { jobs: Record<string, { steps?: { name?: string }[] }> }).jobs
    for (const name of ['check', 'build']) {
      const names = (jobs[name]?.steps ?? []).map(step => step.name)
      const at = names.indexOf('uiVersion matches package-lock.json of the resolved main commit')
      expect(at, name).toBeGreaterThan(names.indexOf('Check out canonical template'))
      expect(at, name).toBeLessThan(names.indexOf('Build and smoke-test'))
    }

    const lock = (version: string) => JSON.stringify({ packages: { '': { dependencies: { '@bxshefby/b24ui-nuxt': version } }, 'node_modules/@bxshefby/b24ui-nuxt': { version } } })
    expect(lockedUiVersion(lock('2.20.0'))).toBe('2.20.0')
    expect(checkUiVersion('2.20.0', lock('2.20.0'))).toBe('2.20.0')
    // Мутации: каталог отстал от lock-файла, диапазон вместо версии, пакета в lock-файле нет
    expect(() => checkUiVersion('2.19.0', lock('2.20.0'))).toThrow(/uiVersion "2\.19\.0".*2\.20\.0/)
    expect(() => checkUiVersion('^2.20.0', lock('2.20.0'))).toThrow(/uiVersion/)
    expect(() => lockedUiVersion(JSON.stringify({ packages: {} }))).toThrow(/нет @bxshefby\/b24ui-nuxt/)
  })

  it('второго списка SHA нет: sources.json удалён, в workflow и скриптах деплоя нет SHA и списка кодов', () => {
    expect(existsSync(resolve(root, 'deploy/templates/sources.json'))).toBe(false)
    for (const file of ['.github/workflows/template-images.yml', ...globSync('deploy/templates/*.{sh,mjs,json}', { cwd: root })]) {
      // Закрепление GitHub Actions по SHA (`uses: …@<sha>`) — не ревизия шаблона
      const text = read(file).split('\n').filter(line => !/^\s*(?:- )?uses: /.test(line)).join('\n')
      expect(text, file).not.toMatch(/\b[0-9a-f]{40}\b/)
    }
    expect(workflow).not.toMatch(/site:\s*\[/)
    expect(new Set(namedIds(workflow).filter(id => id.includes('-'))).size, 'workflow перечисляет коды шаблонов').toBeLessThan(2)
  })

  it('workflow собирает по манифесту: матрица из sources.mjs, клон шаблона на разрешённом SHA main', () => {
    expect(workflow).toContain('node deploy/templates/sources.mjs docs/content/templates.yml')
    expect(workflow).toContain('include: ${{ fromJSON(needs.sources.outputs.matrix) }}')
    expect(workflow).toMatch(/repository: \$\{\{ matrix\.repository \}\}\s+ref: \$\{\{ matrix\.sha \}\}/)
    expect(workflow).toContain('SOURCE_SHA: ${{ matrix.sha }}')
    expect(workflow).toContain('deploy/templates/check-source-ci.sh')
    expect(workflow).toContain('deploy/templates/build-image.sh template-source')
    // При изменении каталога сборка перезапускается
    expect(workflow.match(/- 'docs\/content\/templates\.yml'/g)?.length).toBe(2)
  })

  it('PR только собирает и проверяет: вход в ghcr и push — только из main', () => {
    const jobs = (parse(workflow) as { jobs: Record<string, { if?: string, steps?: { run?: string }[] }> }).jobs
    expect(parse(workflow).on.push.branches).toEqual(['main'])
    expect(parse(workflow).on.pull_request.branches).toEqual(['main'])
    expect(jobs.check?.if).toBe('github.event_name == \'pull_request\'')
    expect(JSON.stringify(jobs.check)).not.toMatch(/docker (login|push)|packages: write/)
    for (const name of ['build', 'promote']) {
      expect(jobs[name]?.if, name).toContain('github.event_name == \'push\'')
      expect(jobs[name]?.if, name).toContain('refs/heads/main')
    }
    expect(build).not.toMatch(/docker (login|push|tag)/)
  })

  it('образ проверяется по закреплённому SHA и /template-build.json', () => {
    expect(build).toContain('rev-parse HEAD) != "$source_sha"')
    for (const field of ['.template == env.SITE', '.repository == env.GITHUB_REPOSITORY', '.sha == env.GITHUB_SHA', '.sourceRepository == $sourceRepository', '.sourceSha == env.SOURCE_SHA', '.runId == env.GITHUB_RUN_ID']) {
      expect(build, field).toContain(field)
    }
  })

  it('разбор манифеста краснеет на поломках', () => {
    const swap = (from: string, to: string) => () => templateSources(catalog.replace(from, to))
    const first = items[0]!
    expect(swap('branch: main', 'branch: other')).toThrow(/branch/)
    expect(swap('branch: main', 'revision: main')).toThrow(/revision/)
    expect(swap('/tree/main', '/tree/old')).toThrow(/ссылка/)
    expect(swap(`repository: ${first.repository}`, 'repository: someone/fork')).toThrow(/repository/)
    expect(swap(`uiVersion: ${first.uiVersion}`, 'uiVersion: ^2.20.0')).toThrow(/uiVersion/)
    expect(swap(`uiVersion: ${first.uiVersion}`, 'uiVersion: latest')).toThrow(/uiVersion/)
    expect(swap(`id: ${items[1]!.id}\n`, `id: ${first.id}\n`)).toThrow()
  })

  it('копий приложений шаблонов в репозитории нет (staging/mock-first/<id>/)', () => {
    for (const id of ids) {
      expect(existsSync(resolve(root, 'staging/mock-first', id)), `staging/mock-first/${id}`).toBe(false)
    }
    // Приложение в staging/ (любой package.json) — снова копия, которую надо держать в синхроне руками
    expect(globSync(['staging/**/package.json', 'staging/**/nuxt.config.ts', 'staging/**/vite.config.ts'], { cwd: root, ignore: ['**/node_modules/**'] })).toEqual([])
  })

  it('в playgrounds нет второго списка шаблонов (бывшая страница /mock-first)', () => {
    const files = globSync(['playgrounds/**/*.{ts,vue}'], { cwd: root, ignore: ['**/node_modules/**', '**/.nuxt/**', '**/.output/**'] })
    const listed = files.filter((file) => {
      const text = readFileSync(resolve(root, file), 'utf8')
      return ids.filter(id => text.includes(`'${id}'`)).length >= 3
    })
    expect(listed, 'список кодов шаблонов в playground — второй источник рядом с docs/content/templates.yml').toEqual([])
  })
})
