// Docs image only. Do not execute scripts from templates or copy their secrets into the catalogue.
import { deepStrictEqual } from 'node:assert'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parse, stringify } from 'yaml'
import { resolveTemplates } from '../templates/sources.mjs'

async function readPublicFile(repository, sha, path) {
  const response = await fetch(`https://raw.githubusercontent.com/${repository}/${sha}/${path}`, {
    redirect: 'error',
    signal: AbortSignal.timeout(15000)
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`${repository}/${path}: HTTP ${response.status}`)
  return response.text()
}

export async function readProfile({ site, repository, sha }, read = readPublicFile) {
  const config = await read(repository, sha, 'vibecode.json')
  if (config === null) return null
  const profiles = JSON.parse(config)
  const workflow = parse(await read(repository, sha, '.github/workflows/vibecode.yml') || '')
  const steps = workflow?.jobs?.deploy?.steps
  const profile = steps?.find(step => step.with?.deploy === 'true')?.with.profile
  if (!['static', 'nitro'].includes(profile) || !await read(repository, sha, 'docs/VIBECODE.md')) {
    throw new Error(`${site}: проверьте workflow и инструкцию Вайбкода`)
  }
  const item = profiles[profile]
  if (!item) throw new Error(`${site}: нет профиля ${profile}`)
  const { directory, runtime, start, healthPath, dataDirs } = item
  if (profile === 'static' && !['starter-vue', 'dashboard-vue'].includes(site)) {
    throw new Error(`${site}: нельзя потерять серверную часть`)
  }
  if (profile === 'static'
    ? runtime !== 'static' || directory !== 'dist' || start !== undefined || healthPath !== '/'
    : runtime !== 'node24' || !['.output', 'vibe-dist'].includes(directory)
      || start !== 'node server/index.mjs' || healthPath !== '/api/health') {
    throw new Error(`${site}: несовместимый профиль ${profile}`)
  }
  // Only expose the known build steps, never arbitrary shell text from a template.
  const buildSteps = workflow.jobs.build?.steps ?? []
  const pack = buildSteps.findIndex(step => step.id === 'pack' && step.with?.profile === profile)
  const commands = buildSteps.slice(0, pack).flatMap(step => (step.run || '').split('\n').map(line => line.trim()))
  const install = commands.indexOf('npm ci')
  const build = commands.indexOf('npm run build')
  const prepare = commands.indexOf('bash scripts/prepare-vibecode.sh')
  if (pack < 0 || install < 0 || build <= install || (directory === 'vibe-dist' ? prepare <= build : prepare !== -1)) {
    throw new Error(`${site}: проверьте порядок сборки и упаковки Вайбкода`)
  }
  const persistent = ['chat', 'chat-vue', 'editor'].includes(site)
  if (persistent
    ? !Array.isArray(dataDirs) || dataDirs.length !== 1 || dataDirs[0] !== `/opt/data/b24-${site}`
    : dataDirs !== undefined) {
    throw new Error(`${site}: проверьте каталог постоянных данных`)
  }
  const serverEnv = persistent
    ? ['CHAT_DATA_DIR', 'CHAT_PROVIDER', 'CHAT_MODEL', 'CHAT_API_KEY']
    : []
  if (site === 'chat') serverEnv.push('NUXT_APP_SECRET', 'NUXT_CSURF_ENCRYPT_SECRET')
  if (site === 'chat-vue') serverEnv.push('SESSION_SECRET')
  const base = `https://github.com/${repository}`
  return {
    vibecode: {
      sha, profile, runtime, directory, healthPath,
      install: commands[install],
      build: commands[build],
      ...(prepare >= 0 ? { prepare: commands[prepare] } : {}),
      // The shared Starter Action binds port 3000 and runs tar -C <directory> .
      port: 3000,
      archiveRoot: '.',
      ...(start ? { start } : {}),
      serverEnv,
      ...(persistent ? { dataDirs } : {}),
      config: `${base}/blob/main/vibecode.json`,
      guide: `${base}/blob/main/docs/VIBECODE.md`,
      workflow: `${base}/actions/workflows/vibecode.yml`
    }
  }
}

export async function buildCatalog(text, head, read) {
  const catalog = parse(text)
  const sources = resolveTemplates(text, head)
  for (const [index, source] of sources.entries()) {
    const item = catalog.items[index]
    if ('deploy' in item) throw new Error(`${source.site}: не сохраняйте профиль в исходном каталоге`)
    const deploy = await readProfile(source, read)
    if (deploy) item.deploy = deploy
    else console.warn(`${source.site}: в main ещё нет vibecode.json`)
  }
  return stringify(catalog, { lineWidth: 0 })
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const file = 'docs/content/templates.yml'
  const text = readFileSync(file, 'utf8')
  if (process.argv[2] === '--check-image') {
    const response = await fetch('http://127.0.0.1:3000/mcp/', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'accept': 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'b24-ui-list-templates', arguments: {} } }),
      signal: AbortSignal.timeout(30000)
    })
    const { result } = await response.json()
    const { templates } = JSON.parse(result.content[0].text)
    const profiles = rows => rows.map(item => [item.id, item.deploy?.vibecode])
    deepStrictEqual(profiles(templates), profiles(parse(text).items))
  } else {
    writeFileSync(file, await buildCatalog(text))
  }
}
