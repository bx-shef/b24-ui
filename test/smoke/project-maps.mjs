// Read only public documents from the canonical repositories. Never execute their code.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { getPublicResponse } from '../../deploy/templates/public-response.mjs'

const { items } = parse(readFileSync('docs/content/templates.yml', 'utf8'))
const origins = new Set(['https://b24-ui.bx-shef.by'])
const repositories = ['bx-shef/b24-ui']
for (const { id, repository, branch } of items) {
  if (!/^[a-z0-9-]+$/.test(id) || repository !== `bx-shef/b24-ui-template-${id}` || branch !== 'main') {
    throw new Error('Unexpected template source')
  }
  origins.add(`https://${id}.templates.bx-shef.by`)
  repositories.push(repository)
}

const cache = new Map()
function api(path) {
  if (!cache.has(path)) {
    const data = execFileSync('gh', ['api', `repos/${path}`], { encoding: 'utf8', timeout: 20000 })
    cache.set(path, JSON.parse(data))
  }
  return cache.get(path)
}

const seen = new Set()
for (const repository of repositories) {
  const map = repository === 'bx-shef/b24-ui'
    ? readFileSync('docs/project-map.md', 'utf8')
    : Buffer.from(api(`${repository}/contents/docs/project-map.md?ref=main`).content, 'base64').toString('utf8')
  const open = map.split(/^## Открытые задачи\s*$/m)[1]?.split(/^## /m)[0]
  if (!open) throw new Error(`${repository}: missing open issues section`)
  // Also check plain #N and owner/repo#N references outside Markdown links.
  const plain = open.replace(/\[[^\]]*\]\([^)]+\)/g, '')
  for (const [, project, number] of plain.matchAll(/(?:^|[\s(])(bx-shef\/[\w-]+)?#(\d+)\b/g)) {
    const issue = api(`${project || repository}/issues/${number}`)
    if (issue.state !== 'open') throw new Error(`${repository}: closed task #${number}`)
  }
  for (const [, href] of map.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) {
    const url = new URL(href)
    if (origins.has(url.origin)) {
      if (!seen.has(href)) {
        const page = await getPublicResponse(href, url.origin)
        await page.body?.cancel()
      }
      seen.add(href)
      continue
    }
    if (url.origin !== 'https://github.com' || url.username || url.password) throw new Error('Unexpected host')
    const parts = url.pathname.replace(/\/$/, '').match(/^\/(bx-shef|nuxt-ui-templates|bitrix24)\/([\w.-]+)(?:\/(.*))?$/)
    if (!parts) throw new Error('Unexpected GitHub path')
    const [, owner, repo, path = ''] = parts
    const slug = `${owner}/${repo}`
    if (!path || path === 'issues') {
      if (path && url.searchParams.get('q') !== 'is:issue is:open') throw new Error('Expected open issues filter')
      const repoInfo = api(slug)
      if (path) {
        if (!repoInfo.has_issues) throw new Error(`${slug}: issues disabled`)
        const issues = api(`${slug}/issues?state=open&per_page=1`)
        if (!Array.isArray(issues) || issues.some(entry => entry.state !== 'open')) {
          throw new Error(`${slug}: invalid open issues response`)
        }
      }
    } else if (/^(?:issues|pull)\/\d+$/.test(path)) {
      const issue = api(`${slug}/${path.replace('pull/', 'pulls/')}`)
      if (open.includes(`(${href})`) && issue.state !== 'open') throw new Error(`${repository}: closed task ${href}`)
    } else if (/^(?:tree|commits)\/(?:main|[a-f0-9]{40})$/.test(path)) {
      api(`${slug}/commits/${path.split('/')[1]}?per_page=1`)
    } else if (/^blob\/main\/[\w./-]+$/.test(path) && !path.includes('..')) {
      api(`${slug}/contents/${path.slice(10)}?ref=main`)
    } else if (/^releases\/tag\/v[\d.]+$/.test(path)) {
      api(`${slug}/${path.replace('tag/', 'tags/')}`)
    } else if (/^actions\/workflows\/[\w-]+\.yml$/.test(path)) {
      api(`${slug}/contents/.github/workflows/${path.split('/').at(-1)}?ref=main`)
    } else {
      throw new Error(`${repository}: unsupported GitHub path`)
    }
    seen.add(href)
  }
  console.log(`${repository}: project map checked`)
}
console.log(`${seen.size} distinct external links checked`)
