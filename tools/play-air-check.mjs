// No AI requests by default. A paid pass handles one fixed synthetic case at a time.
import { strict as assert } from 'node:assert'
import { deflateSync } from 'node:zlib'
import { chromium } from 'playwright-core'
import { journeys, checkJourney } from './play-air-journeys.mjs'

const url = new URL(process.env.PLAY_URL || 'http://localhost:4173/play/')
const [id, mode = 'control'] = process.argv.slice(2)
const cases = id ? journeys.filter(item => item.id === id) : journeys
assert(cases.length && ['control', 'text', 'shot'].includes(mode))
const negative = process.env.PLAY_NEGATIVE_CONTROL === '1'
if (negative) assert(['task', 'chat'].includes(id) && mode === 'control', 'Use the task or chat control for the deliberate failure')
const paid = mode !== 'control'
const limit = Number(process.env.PLAY_POST_LIMIT || 0)
if (paid) {
  assert(id && Number.isInteger(limit) && limit > 0 && limit <= 10, 'Specify one case and PLAY_POST_LIMIT=1..10')
  assert.equal(url.href, 'https://b24-ui.bx-shef.by/play/')
}
const browser = await chromium.launch({ chromiumSandbox: true, executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' })
let posts = 0
let authorized
let denied = false
async function open(hash = '') {
  const page = await browser.newPage({ viewport: { width: 1100, height: 700 }, reducedMotion: 'reduce', serviceWorkers: 'block' })
  page.setDefaultTimeout(15000)
  await page.route('**/*', async (route) => {
    const req = route.request()
    if (req.method() !== 'POST') return route.continue()
    if (!paid || !authorized || authorized.page !== page || req.isNavigationRequest() || req.frame() !== page.mainFrame()
      || req.url() !== url.origin + '/api/ai/play' || posts >= limit || denied) return route.abort()
    let body
    try {
      body = req.postDataJSON()
    } catch {
      return route.abort()
    }
    if (typeof body?.prompt !== 'string' || (!(body.verify && posts > 0 && body.prompt.endsWith(authorized.prompt))
      && (!body.prompt.startsWith(authorized.prompt) || !!body.image !== (mode === 'shot')))) return route.abort()
    posts++
    const start = Date.now()
    const response = await route.fetch({ maxRedirects: 0, timeout: 100000 })
    if (response.status() === 429) denied = true
    const h = response.headers()
    console.log(JSON.stringify({ id, mode, posts, status: response.status(), ms: Date.now() - start, model: h['x-play-model'], reader: h['x-play-reader'], retry: h['x-play-retry'], failure: h['x-play-failure'], validation: h['x-play-validation'], validationRetry: h['x-play-validation-retry'], wait: h['retry-after'] }))
    await route.fulfill({ response })
  })
  await page.goto(url.href + hash, { waitUntil: 'domcontentloaded' })
  return page
}

async function inspect(page, item) {
  const frame = page.frameLocator('iframe').first()
  await frame.locator('#app > *').first().waitFor({ state: 'attached' })
  // Give the sandbox its reference viewport, independent of editor/chat width.
  await page.addStyleTag({ content: '.vue-repl .iframe-container iframe{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;z-index:99999!important}' })
  await page.locator('iframe').first().evaluate((el) => {
    for (let parent = el.parentElement; parent; parent = parent.parentElement) {
      parent.style.transform = 'none'
      parent.style.overflow = 'visible'
      parent.style.contain = 'none'
      parent.style.zIndex = '999999'
    }
  })
  await frame.locator('body').evaluate(async (body) => {
    await body.ownerDocument.fonts.ready
    if (!getComputedStyle(body).getPropertyValue('--ui-font-family-primary')) throw new Error('Missing B24 UI styles')
    if (innerWidth !== 1100 || innerHeight !== 700) throw new Error('Unexpected viewport')
  })
  if (item.trigger && !await frame.getByRole('dialog').count()) {
    const trigger = frame.getByRole('button', { name: item.trigger, exact: true }).first()
    if (await trigger.isVisible()) await trigger.click()
  }
  await frame.locator('body').evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    await Promise.allSettled(document.getAnimations().filter(a => a.effect?.getComputedTiming().endTime < 1500).map(a => a.finished))
  })
  const shot = await page.locator('iframe').first().screenshot({ animations: 'disabled' })
  await checkJourney(frame, item, mode === 'shot' && posts > 0)
  return shot
}

try {
  for (const item of cases) {
    if (negative) {
      const broken = id === 'chat'
        ? item.code.replace('in messages"', 'in messages.slice(0, 1)"').replace('</div><B24Textarea', '</div><p role="alert">{{ messages[1] }}</p><B24Textarea')
        : item.code.replace('Выполнено', 'Не выполнено')
      assert.notEqual(broken, item.code)
      const regression = await open('?view=preview#' + deflateSync(JSON.stringify({ 'App.vue': broken }), { level: 9 }).toString('base64'))
      await assert.rejects(inspect(regression, item), id === 'chat' ? /Missing ordered history/ : /Expected completion status/)
      console.log('Invalid behavior detected', id)
      await regression.close()
    }
    const control = await open('?view=preview#' + deflateSync(JSON.stringify({ 'App.vue': item.code }), { level: 9 }).toString('base64'))
    const shot = await inspect(control, item)
    console.log(item.id, 'control OK')
    await control.close()
    if (!paid) continue
    const page = await open()
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.locator('#play-chat-toggle').click()
    const chat = page.locator('#play-chat')
    const editor = page.locator('.CodeMirror').first()
    const code = () => editor.evaluate(el => el.CodeMirror.getValue())
    const original = await code()
    if (mode === 'shot') {
      await page.locator('input[type=file]').last().setInputFiles({ name: 'example.png', mimeType: 'image/png', buffer: shot })
      await chat.locator('img[alt="Скриншот для отправки"]').waitFor()
    }
    const prompt = mode === 'text' ? item.prompt : 'Собери интерфейс по кадру. Сохрани тексты, расположение и главное действие. Используй компоненты B24 UI и локальные данные.'
    await chat.locator('textarea').first().fill(prompt)
    authorized = { page, prompt }
    const response = page.waitForResponse(r => r.request().method() === 'POST' && r.url() === url.origin + '/api/ai/play', { timeout: 105000 })
    await chat.locator('[aria-label="Отправить"]').click()
    assert((await response).ok(), 'Generation failed')
    await chat.locator('[aria-label="Остановить"]').waitFor({ state: 'hidden', timeout: 210000 })
    authorized = undefined
    const accept = chat.getByRole('button', { name: 'Применить', exact: true })
    if (await accept.isVisible()) await accept.click()
    await page.waitForFunction(() => location.hash.length > 1)
    const generated = await code()
    assert.notEqual(generated, original)
    const saved = new URL(page.url()).hash
    const reopen = await open('?view=preview' + saved)
    try {
      assert.equal(await reopen.locator('.CodeMirror').first().evaluate(el => el.CodeMirror.getValue()), generated)
      await inspect(reopen, item)
    } finally {
      await reopen.close()
      if (!await chat.isVisible()) await page.locator('#play-chat-toggle').click()
      await chat.getByRole('button', { name: 'Отменить', exact: true }).click()
      if (await accept.isVisible()) await accept.click()
      await page.waitForFunction(() => !location.hash)
      assert.equal(await code(), original)
      console.log(item.id, mode, 'undo OK')
    }
    console.log(item.id, mode, 'action, link and undo OK')
    await page.close()
  }
} finally {
  await browser.close()
}
