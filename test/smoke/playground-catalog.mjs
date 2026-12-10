import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { inflateSync } from 'node:zlib'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE ? resolve(process.env.PLAYWRIGHT_CORE) : 'playwright-core')
const site = new URL(process.env.PLAYGROUND_SITE || 'https://b24-ui.bx-shef.by/')
const shard = Number(process.env.SHARD || 0)
const shards = Number(process.env.SHARDS || 1)
const response = await fetch(new URL('llms.txt', site))
if (!response.ok) throw new Error(`llms.txt HTTP ${response.status}`)
const routes = [...new Set(Array.from((await response.text()).matchAll(/\/raw\/docs\/components\/([\w-]+)\.md\)/g), match => match[1]))].sort()
if (!routes.length) throw new Error('No component pages in llms.txt')
const browser = await chromium.launch({ chromiumSandbox: true, executablePath: process.env.CHROME_PATH || undefined })
const context = await browser.newContext()
const page = await context.newPage()
const seen = new Set()
const failures = []
let skipped = 0

async function checkPreview(url) {
  const preview = await context.newPage()
  try {
    const files = JSON.parse(inflateSync(Buffer.from(url.hash.slice(1), 'base64')))
    const code = files['App.vue']
    if (!code) throw new Error('Missing App.vue')
    await preview.goto(url.href, { waitUntil: 'domcontentloaded' })
    const frame = preview.frameLocator('iframe').first()
    const error = preview.locator('.msg.err').first()
    await Promise.race([
      frame.locator('#app[data-v-app]').waitFor({ state: 'attached' }),
      error.waitFor({ state: 'visible' }).then(async () => { throw new Error(await error.textContent()) })
    ])
    // Vue reports some setup/async errors after mount.
    await preview.waitForTimeout(350)
    if (await error.isVisible()) throw new Error(await error.textContent())
    const editor = preview.locator('.cm-content').first()
    await editor.press('Control+a')
    const loaded = await editor.evaluate((element) => {
      const clipboardData = new DataTransfer()
      element.dispatchEvent(new ClipboardEvent('copy', { bubbles: true, cancelable: true, clipboardData }))
      return clipboardData.getData('text/plain')
    })
    if (loaded.trim() !== code.trim()) throw new Error('Editor did not load the linked example')
  } finally {
    await preview.close()
  }
}

try {
  for (const [index, route] of routes.entries()) {
    if (index % shards !== shard) continue
    try {
      await page.goto(new URL(`docs/components/${route}/`, site).href, { waitUntil: 'domcontentloaded' })
      await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__)
      const groups = page.locator('[class~="group/component"]')
      const count = await groups.count()
      for (let i = 0; i < count; i++) {
        const group = groups.nth(i)
        // Some examples live in inactive, still-mounted tabs. Open outer tabs first.
        const tabs = await group.evaluate((element) => {
          const ids = []
          for (let p = element.parentElement; p; p = p.parentElement) {
            if (p.getAttribute('role') === 'tabpanel' && p.id) ids.unshift(p.id)
          }
          return ids
        })
        for (const id of tabs) {
          const tab = page.locator(`[role="tab"][aria-controls=${JSON.stringify(id)}]`)
          if (await tab.count() && await tab.getAttribute('aria-selected') !== 'true') await tab.click()
        }
        await group.scrollIntoViewIfNeeded()
        const action = group.locator('a[href*="/play/#"], [data-playground-unavailable]').first()
        await action.waitFor({ state: 'attached' })
        const href = await action.getAttribute('href')
        if (!href) {
          skipped++
          continue
        }
        if (seen.has(href)) continue
        seen.add(href)
        const url = new URL(href, site)
        if (url.origin !== site.origin || !url.pathname.endsWith('/play/')) throw new Error('Unexpected playground URL')
        try {
          await checkPreview(url)
        } catch (error) {
          failures.push(`${route} example ${i + 1}: ${error.message}`)
        }
      }
    } catch (error) {
      failures.push(`${route}: ${error.message}`)
    }
  }
} finally {
  await browser.close()
}
console.log(`Checked ${seen.size} distinct previews. ${skipped} unavailable in the single-file playground.`)
if (!seen.size || failures.length) {
  console.error(failures.join('\n'))
  process.exitCode = 1
}
