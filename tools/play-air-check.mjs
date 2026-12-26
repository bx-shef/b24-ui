// No AI requests by default. A paid pass handles one fixed synthetic case at a time.
import { strict as assert } from 'node:assert'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deflateSync } from 'node:zlib'
import { chromium } from 'playwright-core'
import { additional, heldOut } from './play-acceptance.mjs'
import { journeys, checkJourney } from './play-air-journeys.mjs'

const url = new URL(process.env.PLAY_URL || 'http://localhost:4173/play/')
const [id, mode = 'control'] = process.argv.slice(2)
const suite = process.env.PLAY_ACCEPTANCE === '1' ? [...journeys, ...additional, ...heldOut] : journeys
// The open reference panel completely covers the page heading at 1100px.
const cases = (id ? suite.filter(item => item.id === id) : suite).map(item =>
  mode === 'shot' && item.id === 'panel' ? { ...item, title: 'Профиль', panelHeading: true } : item
)
const screens = id === 'screens' && mode === 'control'
assert(screens || (cases.length && ['control', 'text', 'shot'].includes(mode)))
const negative = process.env.PLAY_NEGATIVE_CONTROL === '1'
if (negative) assert(['task', 'chat'].includes(id) && mode === 'control', 'Use the task or chat control for the deliberate failure')
const chain = process.env.PLAY_CHAIN === '1'
const paid = mode !== 'control'
const limit = Number(process.env.PLAY_POST_LIMIT || 0)
if (paid) {
  assert(id && Number.isInteger(limit) && limit > 0 && limit <= 10, 'Specify one case and PLAY_POST_LIMIT=1..10')
  assert.equal(url.href, 'https://b24-ui.bx-shef.by/play/')
}
const captures = process.env.PLAY_SAVE_FRAMES === '1' && paid && mode === 'shot'
  ? mkdtempSync(join(tmpdir(), 'play-air-'))
  : undefined
if (captures) console.log('Synthetic test frames:', captures)
const evidence = chain && paid && process.env.PLAY_SAVE_AUDIT === '1' ? mkdtempSync(join(tmpdir(), 'play-audit-')) : undefined
if (evidence) console.log('Private synthetic audit:', evidence)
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
    if (typeof body?.prompt !== 'string') return route.abort()
    if (body.verify !== undefined) {
      if (body.verify !== true || 'image' in body || posts <= authorized.start || !body.prompt.endsWith(authorized.prompt)) return route.abort()
    } else if (!body.prompt.startsWith(authorized.prompt) || !!body.image !== !!authorized.image) return route.abort()
    posts++
    const start = Date.now()
    const response = await route.fetch({ maxRedirects: 0, timeout: 100000 })
    if (response.status() === 429) denied = true
    const h = response.headers()
    console.log(JSON.stringify({ id, mode, posts, status: response.status(), ms: Date.now() - start, model: h['x-play-model'], reader: h['x-play-reader'], imageStage: h['x-play-image-stage'], retry: h['x-play-retry'], failure: h['x-play-failure'], validation: h['x-play-validation'], validationRetry: h['x-play-validation-retry'], wait: h['retry-after'] }))
    await route.fulfill({ response })
  })
  await page.goto(url.href + hash, { waitUntil: 'domcontentloaded' })
  return page
}

async function openDialog(frame, item) {
  if (!item.trigger || await frame.getByRole('dialog').count()) return
  const trigger = frame.getByRole('button', { name: item.trigger, exact: true }).first()
  if (await trigger.isVisible()) return trigger.click()
  if (mode === 'shot') {
    const alternate = frame.getByRole('button', { name: /^(?:Открыть|Показать)(?: окно| панель)?$/i })
    if (await alternate.count() === 1) await alternate.click()
  }
}

async function previewFrame(page, width, height) {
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
  await frame.locator('body').evaluate(async (body, [w, h]) => {
    await body.ownerDocument.fonts.ready
    if (!getComputedStyle(body).getPropertyValue('--ui-font-family-primary')) throw new Error('Missing B24 UI styles')
    if (innerWidth !== w || innerHeight !== h) throw new Error('Unexpected viewport')
  }, [width, height])
  return frame
}

async function inspect(page, item, capture = true) {
  const frame = await previewFrame(page, 1100, 700)
  await openDialog(frame, item)
  await frame.locator('body').evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    await Promise.allSettled(document.getAnimations().filter(a => a.effect?.getComputedTiming().endTime < 1500).map(a => a.finished))
  })
  const shot = await page.locator('iframe').first().screenshot({ animations: 'disabled' })
  if (captures && capture) writeFileSync(join(captures, posts ? 'result.png' : 'control.png'), shot, { flag: 'wx', mode: 0o600 })
  await checkJourney(frame, item, mode === 'shot' && posts > 0)
  return shot
}

async function checkScreen(name, width, height) {
  const code = readFileSync(new URL('../docs/server/play/' + name + '.vue.txt', import.meta.url), 'utf8')
  const page = await open('?view=preview#' + deflateSync(JSON.stringify({ 'App.vue': code }), { level: 9 }).toString('base64'))
  await page.setViewportSize({ width, height })
  const frame = await previewFrame(page, width, height)
  const office = name === 'office'
  const button = label => frame.getByRole('button', { name: label, exact: true }).first()
  const trigger = button(office ? 'Открыть' : 'Каталог')
  await trigger.press('Enter')
  const root = frame.locator(office ? '.office-window' : '.market-shell')
  await root.waitFor()
  const action = button(office ? 'Создать офис' : 'Создать приложение')
  await action.waitFor()
  await root.evaluate(async (el) => {
    await el.ownerDocument.fonts.ready
    await Promise.allSettled(el.getAnimations({ subtree: true }).filter(a => a.effect?.getComputedTiming().endTime < 1500).map(a => a.finished))
  })
  assert(await root.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1))
  if (width === 996 || width === 1425) {
    const rect = await root.boundingBox()
    const cta = await action.boundingBox()
    assert(Math.abs(rect.x - (office ? 12 : 318)) <= 4 && Math.abs(rect.y - (office ? 7 : 82)) <= 4, JSON.stringify(rect))
    assert(Math.abs(cta.width - (office ? 148 : 184)) <= 8, JSON.stringify(cta))
  }
  if (office) {
    await action.press('Enter')
    await frame.getByText('Офис создан в примере').waitFor()
  } else {
    const search = button('Поиск')
    const close = button('Закрыть')
    assert(Math.abs((await search.boundingBox()).y - (await close.boundingBox()).y) < 2)
    await action.press('Enter')
    const input = root.locator('input').first()
    await input.waitFor()
    const field = await input.boundingBox()
    const dismiss = await close.boundingBox()
    assert(Math.abs(field.y + field.height / 2 - dismiss.y - dismiss.height / 2) < 3)
    assert(field.x + field.width <= dismiss.x)
    await input.fill('zzz')
    await frame.getByText('Ничего не найдено').waitFor()
    await button('Очистить поиск').press('Enter')
    assert.equal(await input.inputValue(), '')
    assert(await input.evaluate(el => el === el.ownerDocument.activeElement))
    await button('Почта').waitFor()
    await button('Календарь').waitFor()
    await input.fill('Поч')
    await button('Почта').press('Enter')
    await button('Назад').press('Enter')
    assert.equal(await input.inputValue(), 'Поч')
    assert(await button('Почта').evaluate(el => el === el.ownerDocument.activeElement))
    await close.press('Enter')
  }
  await root.waitFor({ state: 'hidden' })
  await page.close()
  console.log(name, width, 'layout and actions OK')
}

try {
  if (screens) {
    for (const name of ['office', 'catalog']) {
      for (const [width, height] of [name === 'office' ? [996, 561] : [1425, 891], [320, 700], [390, 844], [1440, 900]]) {
        await checkScreen(name, width, height)
      }
    }
  }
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
    const prompt = mode === 'text' ? item.prompt : 'Собери интерфейс по кадру. Сохрани тексты, расположение и главное действие. Используй компоненты B24 UI и локальные данные.' + (item.hidden ? ' ' + item.hidden : '')
    await chat.locator('textarea').first().fill(prompt)
    authorized = { page, start: posts, prompt, image: mode === 'shot' }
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
    }
    if (chain) {
      const send = async (text) => {
        await chat.locator('textarea').first().fill(text)
        authorized = { page, start: posts, prompt: text === 'Исправь' ? 'Выполни предложение по текущему коду. ' : text }
        await chat.locator('[aria-label="Отправить"]').click()
        await chat.locator('[aria-label="Остановить"]').waitFor({ state: 'hidden', timeout: 210000 })
        authorized = undefined
        if (await accept.isVisible()) await accept.click()
        await page.waitForTimeout(1100)
        assert(!denied, 'Rate limit')
      }
      const marker = '<!-- Ручная пометка -->'
      const marked = generated + '\n' + marker
      await editor.evaluate((el, text) => el.CodeMirror.setValue(text), marked)
      await page.waitForTimeout(1400)
      assert.equal(await code(), marked)
      await send('Проверь UX. Предложи одну конкретную правку доступности без изменения данных, текстов и действий. Объясни причину и как проверить результат.')
      assert.equal(await code(), marked)
      const snapshot = async (name) => {
        if (!evidence) return
        const frame = page.frameLocator('iframe').first()
        const report = { code: await code(), conversation: await chat.textContent(), tree: await frame.locator('body').ariaSnapshot() }
        writeFileSync(join(evidence, name + '.json'), JSON.stringify(report), { flag: 'wx', mode: 0o600 })
      }
      await snapshot('before')
      await send('Исправь')
      await snapshot('after')
      const corrected = await code()
      assert(corrected.includes(marker), 'Lost manual edit')
      console.log('Audit changed source', corrected !== marked)
      const title = item.title + ' · Демо'
      await send('Измени только заголовок «' + item.title + '» на «' + title + '».')
      const renamed = await code()
      assert(renamed.includes(title) && renamed.includes(marker), 'Heading edit failed')
      const table = ['search', 'filter'].includes(item.action)
      const label = table
        ? (item.action === 'search' ? 'Найти компанию' : 'Найти сделку')
        : ({ save: 'Сохранить', finish: 'Завершить', send: 'Отправить', dismiss: 'Закрыть', cancel: 'Отмена' })[item.action] ?? item.editLabel
      const target = table ? 'placeholder поля поиска' : 'подпись кнопки'
      const change = (from, to) => send('Измени только ' + target + ' «' + from + '» на «' + to + '».')
      const temporary = label + ' сейчас'
      const preview = page.frameLocator('iframe').first()
      const assertLabel = async (name) => {
        await openDialog(preview, item)
        const target = table ? preview.getByPlaceholder(name, { exact: true }) : preview.getByRole('button').filter({ hasText: name })
        await target.first().waitFor({ state: 'visible', timeout: 5000 })
        if (!table) assert.equal((await target.first().textContent()).trim(), name)
      }
      await assertLabel(label)
      await change(label, temporary)
      await assertLabel(temporary)
      const intermediate = await code()
      assert(intermediate.includes(temporary) && intermediate.includes(title) && intermediate.includes(marker), 'Label edit failed')
      await change(temporary, label)
      await assertLabel(label)
      const restored = await code()
      assert.equal(restored, renamed, 'Unrelated changes')
      await chat.getByRole('button', { name: 'Отменить', exact: true }).click()
      if (await accept.isVisible()) await accept.click()
      await page.waitForFunction(text => document.querySelector('.CodeMirror').CodeMirror.getValue() === text, intermediate)
      await assertLabel(temporary)
      await chat.getByRole('button', { name: 'Повторить', exact: true }).click()
      if (await accept.isVisible()) await accept.click()
      await page.waitForFunction(text => document.querySelector('.CodeMirror').CodeMirror.getValue() === text, restored)
      await page.waitForTimeout(1100)
      const fresh = await open('?view=preview' + new URL(page.url()).hash)
      assert.equal(await fresh.locator('.CodeMirror').first().evaluate(el => el.CodeMirror.getValue()), restored)
      await inspect(fresh, { ...item, title }, false)
      await fresh.close()
      console.log('Three edits, marker, undo, redo and reopened action OK')
      assert.notEqual(corrected, marked, 'No audit fix')
    } else {
      if (!await chat.isVisible()) await page.locator('#play-chat-toggle').click()
      await chat.getByRole('button', { name: 'Отменить', exact: true }).click()
      if (await accept.isVisible()) await accept.click()
      await page.waitForFunction(() => !location.hash)
      assert.equal(await code(), original)
      console.log(item.id, mode, 'undo OK')
    }
    console.log(item.id, mode, chain ? 'Chain executed, review UX separately' : 'action, link and undo OK')
    await page.close()
  }
} finally {
  await browser.close()
}
