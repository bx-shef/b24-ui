// Run against a deployed build. The meeting hash is supplied separately, never logged.
// No model requests. The editor action must run entirely in the Play client.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const site = 'https://b24-ui.bx-shef.by'
let path
try {
  path = new URL(process.env.PLAY_MEETING_URL || '/', site)
} catch {
  throw new Error('Invalid PLAY_MEETING_URL')
}
delete process.env.PLAY_MEETING_URL
assert(path.origin === site && path.pathname === '/play/' && !path.username && !path.password && /^#[-\w+/=]{10,12000}$/.test(path.hash), 'Supply PLAY_MEETING_URL with the original meeting link')
path.search = ''
const build = async () => {
  const response = await fetch(site + '/_nuxt/builds/latest.json?t=' + Date.now(), { redirect: 'error', signal: AbortSignal.timeout(15000) })
  assert(response.ok)
  const { id } = await response.json()
  assert(typeof id === 'string' && id.length > 0)
  return id
}
const version = await build()
console.log('Nuxt build', version)
if (process.env.PLAY_EXPECT_BUILD) assert.equal(version, process.env.PLAY_EXPECT_BUILD)
const browser = await chromium.launch({ chromiumSandbox: true, executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' })
let unexpected = false

async function tab(width, height) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', serviceWorkers: 'block' })
  await context.route('**/*', async (route) => {
    const request = route.request()
    const target = new URL(request.url())
    if (target.pathname.startsWith('/api/ai')) unexpected = true
    if (!['GET', 'HEAD'].includes(request.method()) || ![site, 'https://cdn.jsdelivr.net', 'https://esm.sh'].includes(target.origin)) return route.abort()
    try {
      const response = await route.fetch({ maxRedirects: 0, timeout: 15000 })
      if (response.status() >= 300 && response.status() < 400) return route.abort()
      return await route.fulfill({ response })
    } catch {
      return route.abort().catch(() => {})
    }
  })
  const page = await context.newPage()
  page.setDefaultTimeout(20000)
  return page
}

async function meeting(width, height) {
  const page = await tab(width, height)
  assert.equal(process.env.PLAY_TRUST_REVIEWED_SOURCE, 'yes', 'Review the meeting example before opting into execution')
  for (const query of ['', '?view=preview']) {
    const url = new URL(path)
    url.search = query
    await page.goto(url.href, { waitUntil: 'domcontentloaded' })
    if (!query) await page.locator('.CodeMirror').first().waitFor()
    else await page.locator('.vue-repl iframe').first().waitFor({ state: 'attached' })
    assert.equal(await page.getByRole('heading', { name: 'Проект в Play' }).count(), 0)
    assert.equal(await page.getByRole('button', { name: 'Файлы проекта' }).count(), 0)
  }
  assert.equal(await page.locator('.vue-repl iframe').first().getAttribute('sandbox'), 'allow-scripts allow-forms')
  const preview = page.frameLocator('iframe').first()
  await preview.getByText('Показать итоги встречи').click()
  const title = preview.getByText('Итоги встречи готовы').last()
  await title.waitFor()
  if (width < 720) {
    const frame = await page.locator('iframe').first().boundingBox()
    const toggle = await page.locator('footer').getByRole('button', { name: 'Код', exact: true }).boundingBox()
    assert(frame && toggle && toggle.y >= frame.y + frame.height - 1, 'Code switch overlaps the preview')
    assert(await page.locator('footer').evaluate(el => el.scrollWidth <= el.clientWidth), 'Footer scrolls sideways')
    assert(await title.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'Meeting overflows')
  }
  await page.keyboard.press('Escape')
  await title.waitFor({ state: 'hidden' })
  assert.equal(await page.locator('#play-chat-toggle, #play-chat').count(), 0)
  assert.equal(await page.getByRole('button', { name: 'Копировать код' }).count(), 1)
  await page.context().close()
}

let phase = 'mobile'
try {
  await meeting(390, 810)
  phase = 'desktop'
  await meeting(1280, 850)
  phase = 'network and version'
  for (const method of ['GET', 'POST']) {
    const response = await fetch(site + '/api/ai/play', { method, redirect: 'manual', signal: AbortSignal.timeout(15000) })
    assert([404, 405].includes(response.status))
  }
  assert(!unexpected, 'Play contacted an AI endpoint')
  assert.equal(await build(), version)
} catch {
  // Playwright navigation errors may include the full source hash.
  console.error('Play verification failed at ' + phase)
  process.exitCode = 1
} finally {
  await browser.close()
}
