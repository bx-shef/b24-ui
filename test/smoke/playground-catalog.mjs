import { servePlayDocument } from './playground-document.mjs'
import { samePlayProject } from './playground-url.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { deflateSync, inflateSync } from 'node:zlib'
import { checkInteraction } from './playground-interactions.mjs'
import { checkRenderedContrast, isolatedPreview } from './playground-contrast.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE ? resolve(process.env.PLAYWRIGHT_CORE) : 'playwright-core')
const site = new URL(process.env.PLAYGROUND_SITE || 'https://b24-ui.bx-shef.by/')
// Run linked code only from our own local build. A public URL is never a trust grant.
const reviewed = process.env.GITHUB_ACTIONS === 'true'
  ? process.env.GITHUB_REF === 'refs/heads/main' && ['schedule', 'workflow_dispatch'].includes(process.env.GITHUB_EVENT_NAME)
  : process.env.PLAYGROUND_REVIEWED_IMAGE === 'yes'
if (!reviewed || site.href !== 'http://127.0.0.1:3000/') throw new Error('Use the reviewed local Play image on port 3000 (docs/quality-matrix.md)')
const exceptions = JSON.parse(readFileSync(new URL('./play-exceptions.json', import.meta.url), 'utf8'))
const shard = Number(process.env.SHARD || 0)
const shards = Number(process.env.SHARDS || 1)
const response = await fetch(new URL('llms.txt', site), { redirect: 'error' })
if (!response.ok) throw new Error(`llms.txt HTTP ${response.status}`)
const routes = [...new Set(Array.from((await response.text()).matchAll(/\/raw\/docs\/components\/([\w-]+)\.md\)/g), match => match[1]))].sort()
if (!routes.length) throw new Error('No component pages in llms.txt')
for (const [slug] of exceptions) {
  if (!routes.includes(slug)) throw new Error(`Missing component page in llms.txt: ${slug}`)
}
const reporting = process.env.PLAYGROUND_REPORT && shards === 1
async function buildId() {
  const response = await fetch(new URL('_nuxt/builds/latest.json', site), { redirect: 'error' })
  if (!response.ok) throw new Error('Cannot identify the docs build')
  return (await response.json()).id
}
const build = reporting && await buildId()
const emptyPages = new Set(['app', 'chat', 'dashboard-group', 'dashboard-resize-handle', 'dashboard-search', 'main', 'page', 'page-aside', 'page-body', 'sidebar-layout'])
const playDocument = await servePlayDocument()
const browser = await chromium.launch({ chromiumSandbox: true, executablePath: process.env.CHROME_PATH || undefined })
const context = await browser.newContext({ serviceWorkers: 'block' })
await context.routeWebSocket('**/*', socket => socket.close())
const cdn = new Set(['https://cdn.jsdelivr.net', 'https://esm.sh'])
const assets = new Map()
await context.route('**/*', async (route) => {
  const request = route.request()
  const target = new URL(request.url())
  if (request.method() !== 'GET' || (target.origin !== site.origin && !cdn.has(target.origin))) return route.abort()
  if (target.username || target.password || (request.isNavigationRequest() && target.origin !== site.origin)) return route.abort()
  // This one local endpoint serves only a fixed 200/404, never a redirect.
  if (request.isNavigationRequest() && target.href === 'http://127.0.0.1:3000/play/') {
    return route.continue({ url: playDocument.url })
  }
  // Other continued requests can follow redirects without a second route check.
  // Retain only a bounded number of immutable runtime assets across examples.
  const cacheable = ['script', 'stylesheet', 'font'].includes(request.resourceType())
  const cached = cacheable && assets.get(target.href)
  if (cached) return route.fulfill({ response: cached })
  let result
  try {
    result = await route.fetch({ maxRedirects: 0, maxRetries: 1, timeout: 15000 })
    if (result.status() >= 300 && result.status() < 400) return await route.abort()
    if (result.ok() && assets.size < 80 && cacheable) {
      assets.set(target.href, result)
    }
    await route.fulfill({ response: result })
  } catch {
    await route.abort().catch(() => {})
  } finally {
    if (result && assets.get(target.href) !== result) await result.dispose()
  }
})
const page = await context.newPage()
const seen = new Set()
const coverage = {}
const failures = []
let skipped = 0

async function checkPreview(url, expected, interaction) {
  const preview = await context.newPage()
  preview.setDefaultTimeout(15000)
  try {
    if (url.hash.length > 48000) throw new Error('Oversized Play link')
    const files = JSON.parse(inflateSync(Buffer.from(url.hash.slice(1), 'base64'), { maxOutputLength: 32000 }))
    const code = files['App.vue']
    if (typeof code !== 'string' || !code.trim()) throw new Error('Missing App.vue')
    if (url.origin !== site.origin || url.pathname !== '/play/' || url.search || url.username || url.password) {
      throw new Error('Catalog execution requires the local CI image on main')
    }
    const response = await preview.goto(url.href, { waitUntil: 'domcontentloaded' })
    if (!response?.ok() || response.request().redirectedFrom() || !samePlayProject(url, preview.url())) throw new Error('Unexpected Play navigation')
    const frame = (await isolatedPreview(preview)).contentFrame()
    const error = preview.locator('.msg.err').first()
    await Promise.race([
      frame.locator('#app[data-v-app]').waitFor({ state: 'attached' }),
      error.waitFor({ state: 'visible' }).then(async () => { throw new Error(await error.textContent()) })
    ])
    // Vue reports some setup/async errors after mount.
    await preview.waitForTimeout(350)
    if (await error.isVisible()) throw new Error(await error.textContent())
    if (expected) await frame.getByText(expected, { exact: true }).waitFor({ state: 'visible' })
    const loaded = await preview.locator('.CodeMirror').first().evaluate(element => element.CodeMirror.getValue())
    if (loaded.trim() !== code.trim()) throw new Error('Editor did not load the linked example')
    if (interaction) {
      // Opening an example can mount lazy remote avatars. Keep probes local.
      await preview.route('**/*', (route) => {
        const request = route.request()
        return request.method() === 'GET' && new URL(request.url()).origin === site.origin ? route.fallback() : route.abort()
      })
      const checked = await checkInteraction(interaction, frame, preview)
      if (await error.isVisible()) throw new Error(await error.textContent())
      return checked
    }
  } finally {
    await preview.close()
  }
}

try {
  if (shard === 0) {
    try {
      await checkRenderedContrast(context, site)
    } catch (error) {
      failures.push(`Rendered contrast: ${error.message}`)
    }
    // #558: @vue/repl compiles these two sections independently. Both use
    // optional chaining and nullish coalescing, then share one module scope.
    try {
      const code = `<script setup lang="ts">
class Sample {
  constructor(public n: number) {}
  value = this.n + 1
}
const sample = new Sample(4)
const item: { name?: string } = {}
const prefix = item?.name ?? 'Form'
</script>
<template><p>{{ prefix }} {{ item?.name ?? 'ready' }} {{ sample.value }}</p></template>`
      const url = new URL('play/', site)
      url.hash = deflateSync(JSON.stringify({ 'App.vue': code }), { level: 9 }).toString('base64')
      await checkPreview(url, 'Form ready 5')
    } catch (error) {
      failures.push(`Native expressions: ${error.message}`)
    }
  }

  let consecutiveFailures = 0
  for (const [index, route] of routes.entries()) {
    if (consecutiveFailures >= 5) break
    if (index % shards !== shard) continue
    const counts = { linked: 0, unavailable: 0, interaction: false }
    const missing = []
    coverage[route] = counts
    try {
      const componentUrl = new URL(`docs/components/${route}/`, site)
      const response = await page.goto(componentUrl.href, { waitUntil: 'domcontentloaded' })
      if (response?.request().redirectedFrom() || page.url() !== componentUrl.href) throw new Error('Unexpected component navigation')
      if (!response?.ok()) throw new Error(`Component page HTTP ${response?.status()}`)
      // A tab's lazy content can disappear and reappear during hydration. Use the
      // server's inventory and index each group only within its own active panel.
      const groupSelector = '[class~="group/component"]'
      const plan = await page.evaluate(({ html, selector }) => {
        const doc = new DOMParser().parseFromString(html, 'text/html')
        const counts = new Map()
        const groups = Array.from(doc.querySelectorAll(selector), (group) => {
          const tabs = []
          for (let node = group.parentElement; node; node = node.parentElement) {
            if (node.matches('[role="tabpanel"][aria-labelledby]')) tabs.unshift(node.getAttribute('aria-labelledby'))
          }
          const key = JSON.stringify(tabs)
          const offset = counts.get(key) || 0
          counts.set(key, offset + 1)
          return { tabs, offset, key }
        })
        return groups.map(({ tabs, offset, key }) => ({ tabs, offset, count: counts.get(key) }))
      }, { html: await response.text(), selector: groupSelector })
      if (!plan.length && !emptyPages.has(route)) throw new Error('No example blocks found')
      await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__)
      for (const [i, { tabs, offset, count }] of plan.entries()) {
        if (consecutiveFailures >= 5) throw new Error('Stopping after five consecutive preview failures')
        for (const id of tabs) {
          const tab = page.locator(`[role="tab"][id=${JSON.stringify(id)}]`)
          if (await tab.getAttribute('aria-selected') !== 'true') await tab.click()
        }
        const panel = tabs.length ? `[role="tabpanel"][aria-labelledby=${JSON.stringify(tabs.at(-1))}]` : ''
        const nested = `${panel} [role="tabpanel"] ${groupSelector}`.trim()
        const selector = `${panel} ${groupSelector}:not(${nested})`.trim()
        const result = await page.waitForFunction(({ selector, offset, count }) => {
          const groups = document.querySelectorAll(selector)
          const group = groups[offset]
          if (groups.length !== count || !group?.getClientRects().length) return false
          // Trigger Nuxt's lazy hydration even for a partially visible example.
          group.scrollIntoView({ block: 'center', behavior: 'instant' })
          const action = group.querySelector('a[href*="/play/#"], [data-playground-unavailable]')
          return action && { href: action.getAttribute('href'), unavailable: action.getAttribute('data-playground-unavailable') }
        }, { selector, offset, count }).catch((error) => {
          throw new Error(`Example ${i + 1} did not expose a Play action: ${error.message}`, { cause: error })
        })
        const { href, unavailable } = await result.jsonValue()
        await result.dispose()
        if (!href) {
          missing.push(unavailable)
          counts.unavailable++
          skipped++
          continue
        }
        counts.linked++
        const probe = process.env.PLAYGROUND_INTERACTIONS === '1' && counts.linked === 1
        if (!probe && seen.has(href)) continue
        seen.add(href)
        const url = new URL(href, site)
        if (url.origin !== site.origin || !url.pathname.endsWith('/play/')) throw new Error('Unexpected playground URL')
        try {
          const checked = await checkPreview(url, undefined, probe && route)
          consecutiveFailures = 0
          if (checked) counts.interaction = true
        } catch (error) {
          consecutiveFailures++
          failures.push(`${route} example ${i + 1}: ${error.message}`)
        }
      }
      const expected = exceptions.filter(([slug]) => slug === route).map(([, name]) => name).sort()
      if (JSON.stringify(missing.sort()) !== JSON.stringify(expected)) {
        throw new Error(`Expected unavailable: ${expected.join(', ')}. Found: ${missing.join(', ')}`)
      }
    } catch (error) {
      failures.push(`${route}: ${error.message}`)
    }
  }
} finally {
  playDocument.close()
  await browser.close()
}
console.log(`Checked ${seen.size} distinct previews. ${skipped} unavailable in the single-file playground.`)
if (!seen.size || failures.length) {
  console.error(failures.join('\n'))
  process.exitCode = 1
} else if (reporting) {
  if (!build || build !== await buildId()) throw new Error('Docs changed during the run')
  writeFileSync(process.env.PLAYGROUND_REPORT, JSON.stringify({ site: site.origin, build, distinct: seen.size, coverage }, null, 2))
}
