import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { getPublicResponse } from '../../deploy/templates/public-response.mjs'

const { items } = parse(readFileSync('docs/content/templates.yml', 'utf8'))
if (!items?.length) throw new Error('Empty templates catalog')

for (const item of items) {
  try {
    if (!/^[a-z0-9-]+$/.test(item.id)) throw new Error('Invalid template ID')
    const origin = `https://${item.id}.templates.bx-shef.by`
    const manifest = await (await getPublicResponse(`${origin}/template-build.json`, origin)).json()
    if (item.repository !== `bx-shef/b24-ui-template-${item.id}` || item.branch !== 'main') throw new Error('Invalid template repository')
    const head = execFileSync('gh', ['api', `repos/${item.repository}/git/ref/heads/main`, '--jq', '.object.sha'], { encoding: 'utf8' }).trim()
    // A new main can land while Watchtower is still installing the previous verified build.
    let deploying = false
    if (manifest.sourceSha !== head && /^[a-f0-9]{40}$/.test(manifest.sourceSha)) {
      const runs = JSON.parse(execFileSync('gh', ['api', `repos/${item.repository}/actions/workflows/verify.yml/runs?branch=main&event=push&head_sha=${head}&per_page=1`], { encoding: 'utf8' }))
      deploying = Date.now() - Date.parse(runs.workflow_runs[0]?.created_at) < 2 * 60 * 60 * 1000
      if (deploying) console.log(`${item.id}: main updated less than two hours ago, awaiting deployment`)
    }
    if (manifest.template !== item.id || (!deploying && manifest.sourceSha !== head) || manifest.sourceRepository !== item.repository) {
      throw new Error(`Expected ${item.repository}@${head}, got ${manifest.sourceRepository}@${manifest.sourceSha} (${manifest.template})`)
    }
    const links = [...(item.links || []), ...(item.open_links || [])]
    const demos = new Set(links.map(link => link.to).filter(url => new URL(url).hostname !== 'github.com'))
    if (!demos.size) throw new Error('No demo link')
    for (const url of demos) {
      if (new URL(url).origin !== origin) throw new Error(`Unexpected origin: ${url}`)
      const page = await getPublicResponse(url, origin)
      if (!page.headers.get('content-type')?.includes('text/html')) throw new Error(`Expected HTML: ${url}`)
      await page.body?.cancel()
    }
    console.log(`${item.id}: ${manifest.sourceSha}, ${demos.size} demo URL(s)`)
  } catch (error) {
    console.error(`${item.id}: ${error.message}`)
    process.exitCode = 1
  }
}
