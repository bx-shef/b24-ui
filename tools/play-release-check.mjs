// Run against a deployed build. The meeting hash is supplied separately, never logged.
// No model requests. The editor action must run entirely in the Play client.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { deflateSync, inflateSync } from 'node:zlib'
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
path.search = '?view=preview'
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
    if (request.method() === 'POST' && target.pathname.startsWith('/api/ai')) unexpected = true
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
  await page.goto(path.href, { waitUntil: 'domcontentloaded' })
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
  const toggle = page.locator('#play-chat-toggle')
  await toggle.focus()
  await page.keyboard.press('Enter')
  // The mobile drawer renders its input in a portal, outside the desktop sidebar.
  const field = page.locator('textarea[aria-label="Запрос"]:visible').first()
  await field.waitFor()
  await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Запрос')
  await field.fill('Черновик для проверки')
  if (width < 720) await page.keyboard.press('Escape')
  else await page.locator('#play-chat button[aria-label="Закрыть"]').click()
  await page.waitForFunction(() => document.activeElement?.id === 'play-chat-toggle' && document.activeElement.getAttribute('aria-expanded') === 'false')
  if (width < 720) await field.waitFor({ state: 'hidden' })
  await page.keyboard.press('Control+i')
  await field.waitFor()
  assert.equal(await field.inputValue(), 'Черновик для проверки')
  await page.context().close()
  console.log('meeting OK', width)
}

async function catalog() {
  const page = await tab(511, 755)
  const source = readFileSync('docs/server/play/catalog.vue.txt', 'utf8')
  const hash = deflateSync(JSON.stringify({ 'App.vue': source }), { level: 9 }).toString('base64')
  await page.goto(site + '/play/?view=preview#' + hash, { waitUntil: 'domcontentloaded' })
  const frame = page.frameLocator('iframe').first()
  const trigger = frame.getByRole('button', { name: 'Каталог', exact: true })
  await trigger.waitFor()
  assert.equal(await trigger.evaluate(() => innerWidth), 511)
  const fits = () => trigger.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)
  assert(await fits(), 'Catalog background overflows')
  await trigger.click()
  await frame.getByRole('button', { name: 'Создать приложение' }).waitFor()
  assert(await fits(), 'Catalog overflows')
  await page.context().close()
  console.log('catalog OK')
}

async function editor() {
  const page = await tab(1440, 900)
  await page.goto(site + '/play/', { waitUntil: 'domcontentloaded' })
  await page.locator('#play-chat-toggle').click()
  const code = () => page.locator('.CodeMirror').first().evaluate(el => el.CodeMirror.getValue())
  const before = await code()
  const chat = page.locator('#play-chat')
  async function send(text) {
    await chat.locator('textarea').first().fill(text)
    await chat.locator('[aria-label="Отправить"]').click()
    await chat.getByRole('button', { name: 'Применить', exact: true }).click()
  }
  await send('Добавь в toolbar действие «Сократи выделенное»')
  const { link, files } = await checkAction(page, code)
  await send('Верни как было')
  await page.waitForFunction(() => !location.hash)
  assert.equal(await code(), before)
  const other = await tab(1440, 900)
  await other.goto(link.href, { waitUntil: 'domcontentloaded' })
  const reopened = await checkAction(other, () => other.locator('.CodeMirror').first().evaluate(el => el.CodeMirror.getValue()))
  for (const name of ['App.vue', 'ShortenSelection.vue', 'ai-actions.ts']) assert.equal(reopened.files[name], files[name])
  console.log('editor, undo, new session OK')
}

async function checkAction(page, code) {
  const frame = page.frameLocator('iframe').first()
  const shorten = frame.getByRole('button', { name: 'Сократи выделенное' })
  await shorten.waitFor()
  assert(await shorten.isDisabled())
  const link = new URL(page.url())
  const files = JSON.parse(inflateSync(Buffer.from(link.hash.slice(1), 'base64'), { maxOutputLength: 65536 }).toString())
  assert(files['ShortenSelection.vue'] && files['ai-actions.ts'] && files['App.vue'] === await code())
  const input = frame.locator('[contenteditable=true]').first()
  const initial = await input.textContent()
  assert(initial?.startsWith('Сегодня мы '))
  async function propose() {
    await input.locator('p').first().click()
    await input.press('Control+Home')
    await input.press('Control+Shift+ArrowRight')
    await input.press('Control+Shift+ArrowRight')
    await shorten.click()
    await frame.getByText('Локальный пример без отправки данных').waitFor()
  }
  await propose()
  await frame.getByRole('button', { name: 'Отмена', exact: true }).click()
  assert.equal(await input.textContent(), initial)
  await propose()
  await frame.getByRole('button', { name: 'Заменить', exact: true }).click()
  assert.equal(await input.textContent(), initial.replace(/^Сегодня мы/, 'Сегодня…'))
  await input.press('Control+z')
  assert.equal(await input.textContent(), initial)
  return { link, files }
}

let stage = 'meeting'
try {
  for (const [width, height] of [[320, 700], [390, 844], [1440, 900]]) await meeting(width, height)
  stage = 'catalog'
  await catalog()
  stage = 'editor'
  await editor()
  stage = 'model isolation and build version'
  assert(!unexpected, 'Unexpected model request')
  assert.equal(await build(), version, 'Site changed during the check')
} catch {
  // Browser errors can include the full navigation URL, DOM or source code.
  console.error('Play check failed:', stage)
  process.exitCode = 1
} finally {
  await browser.close()
}
