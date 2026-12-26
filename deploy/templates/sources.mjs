#!/usr/bin/env node
// Каталог задаёт репозитории. Старт и сборка — только из main.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parse } from 'yaml'
import { getPublicResponse, readPublicJson } from './public-response.mjs'

const SHA = /^[0-9a-f]{40}$/
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const VERSION = /^\d+\.\d+\.\d+(?:-[0-9a-z.-]+)?$/

export function templateSources(text) {
  const items = parse(text)?.items
  if (!Array.isArray(items) || items.length === 0) throw new Error('templates.yml: нет items')
  const seen = new Set()
  return items.map((item) => {
    const site = item?.id
    if (typeof site !== 'string' || !ID.test(site)) throw new Error(`templates.yml: неверный id ${JSON.stringify(site)}`)
    if (seen.has(site)) throw new Error(`templates.yml: id ${site} повторяется`)
    seen.add(site)
    const repository = `bx-shef/b24-ui-template-${site}`
    if (item.repository !== repository) throw new Error(`${site}: repository ${JSON.stringify(item.repository)}, ожидался ${repository}`)
    if (item.branch !== 'main' || 'revision' in item) throw new Error(`${site}: используйте branch: main без revision`)
    const uiVersion = item.uiVersion
    if (typeof uiVersion !== 'string' || !VERSION.test(uiVersion)) throw new Error(`${site}: uiVersion не точная версия: ${JSON.stringify(uiVersion)}`)
    for (const link of [...(item.links ?? []), ...(item.open_links ?? [])]) {
      const to = typeof link?.to === 'string' ? link.to : ''
      if (to.startsWith('https://github.com/') && to !== `https://github.com/${repository}/tree/main`) {
        throw new Error(`${site}: ссылка ${to} не на main`)
      }
    }
    return { site, repository, branch: item.branch, uiVersion }
  })
}

export function mainSha(repository) {
  const sha = execFileSync('gh', ['api', `repos/${repository}/git/ref/heads/main`, '--jq', '.object.sha'], { encoding: 'utf8' }).trim()
  if (!SHA.test(sha)) throw new Error(`Неверный SHA main в ${repository}`)
  return sha
}

export function resolveTemplates(text, resolveHead = mainSha) {
  return templateSources(text).map(row => ({ ...row, sha: resolveHead(row.repository) }))
}

function buildInputs() {
  const tree = execFileSync('git', ['ls-tree', 'HEAD', '--', 'deploy/templates', 'docs/content/templates.yml', '.github/workflows/template-images.yml'])
  return createHash('sha256').update(tree).digest('hex')
}

export async function needsUpdate(sources, inputs, read = async (site) => {
  const origin = `https://${site}.templates.bx-shef.by`
  const url = `${origin}/template-build.json`
  return readPublicJson(await getPublicResponse(url, origin), url)
}, recover = true) {
  const runs = new Set()
  const results = await Promise.all(sources.map(async ({ site, repository, sha }) => {
    try {
      const build = await read(site)
      if (!build?.runId) throw new Error('Missing run ID')
      runs.add(build.runId)
      return build.inputs !== inputs || build.template !== site || build.sourceRepository !== repository || build.sourceSha !== sha
    } catch {
      process.stderr.write(`${site}: манифест недоступен\n`)
      return recover
    }
  }))
  return runs.size > 1 || results.some(Boolean)
}

export function templatePublicChecks(text, sources) {
  return parse(text).items.map((item, index) => {
    const { site, sha, repository } = sources[index]
    const origin = `https://${site}.templates.bx-shef.by`
    const links = [...(item.links ?? []), ...(item.open_links ?? [])]
    const urls = [`${origin}/`]
    for (const link of links) {
      const to = link?.to
      if (to === `https://github.com/${repository}/tree/main`) continue
      if (typeof to !== 'string') throw new Error(`${site}: отсутствует ссылка демо`)
      if (Array.from(to).some(char => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) {
        throw new Error(`${site}: управляющий символ в ссылке демо`)
      }
      const url = new URL(to)
      if (url.protocol !== 'https:' || url.origin !== origin || url.username || url.password) {
        throw new Error(`${site}: неверный адрес демо`)
      }
      urls.push(url.href)
    }
    return { site, sha, urls: [...new Set(urls)] }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const file = process.argv[2] ?? 'docs/content/templates.yml'
  const text = readFileSync(file, 'utf-8')
  const sources = resolveTemplates(text)
  const inputs = buildInputs()
  // A broken endpoint alone must not restart all services every half hour.
  const recover = process.env.RECOVER_MISSING === 'true'
  const publish = process.env.GITHUB_EVENT_NAME !== 'schedule' || await needsUpdate(sources, inputs, undefined, recover)
  const matrix = JSON.stringify(sources)
  const checks = JSON.stringify(templatePublicChecks(text, sources))
  console.log(matrix)
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `matrix=${matrix}\nchecks=${checks}\npublish=${publish}\ninputs=${inputs}\n`)
}
