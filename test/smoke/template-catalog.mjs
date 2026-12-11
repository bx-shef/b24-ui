import { readFileSync } from 'node:fs'
import { parse } from 'yaml'

const { items } = parse(readFileSync('docs/content/templates.yml', 'utf8'))
if (!items?.length) throw new Error('Empty templates catalog')

async function get(url) {
  const origin = new URL(url).origin
  for (let redirects = 0; redirects <= 5; redirects++) {
    const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000) })
    if (response.status === 200) return response
    await response.body?.cancel()
    const location = response.headers.get('location')
    if (![301, 302, 303, 307, 308].includes(response.status) || !location) throw new Error(`${url}: HTTP ${response.status}`)
    url = new URL(location, url).href
    if (new URL(url).origin !== origin) throw new Error(`Unexpected redirect: ${url}`)
  }
  throw new Error(`Too many redirects: ${url}`)
}

for (const item of items) {
  try {
    if (!/^[a-z0-9-]+$/.test(item.id)) throw new Error('Invalid template ID')
    const origin = `https://${item.id}.templates.bx-shef.by`
    const manifest = await (await get(`${origin}/template-build.json`)).json()
    if (manifest.template !== item.id || manifest.sourceSha !== item.revision || manifest.sourceRepository !== item.repository) {
      throw new Error(`Expected ${item.repository}@${item.revision}, got ${manifest.sourceRepository}@${manifest.sourceSha} (${manifest.template})`)
    }
    const links = [...(item.links || []), ...(item.open_links || [])]
    const demos = new Set(links.map(link => link.to).filter(url => new URL(url).hostname !== 'github.com'))
    if (!demos.size) throw new Error('No demo link')
    for (const url of demos) {
      if (new URL(url).origin !== origin) throw new Error(`Unexpected origin: ${url}`)
      const page = await get(url)
      if (!page.headers.get('content-type')?.includes('text/html')) throw new Error(`Expected HTML: ${url}`)
      await page.body?.cancel()
    }
    console.log(`${item.id}: ${manifest.sourceSha}, ${demos.size} demo URL(s)`)
  } catch (error) {
    console.error(`${item.id}: ${error.message}`)
    process.exitCode = 1
  }
}
